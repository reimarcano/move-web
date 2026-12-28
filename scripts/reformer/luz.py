"""La luz del Reformer, calculada con Blender (Cycles) en un plató de foto de producto: suelo y
paredes del color de la página, un foco grande en el techo, otro lateral y una franja detrás que
dibuja el brillo del cuero y del barniz. De aquí salen los mapas de luz de la máquina, su sombra
sobre la página y el plató que se refleja en los materiales.

  PLANO=maquetas-reformer-3d/horno/plano.glb npx tsx scripts/reformer/modelo.ts
  blender -b --factory-startup -P scripts/reformer/luz.py -- [foto] [luz] [sombra] [plato] [muestras=64]

Después, hornear.ts comprime el plató. Coordenadas: las del modelo (Y arriba) pasan a las de
Blender (Z arriba) como (x, -z, y)."""

import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HORNO = os.path.join(RAIZ, "maquetas-reformer-3d", "horno")
MODELOS = os.path.join(RAIZ, "public", "modelos")
pedido = [a for a in sys.argv[sys.argv.index("--") + 1 :]] if "--" in sys.argv else []
opciones = dict(a.split("=") for a in pedido if "=" in a)
toca = lambda que: que in pedido
MUESTRAS = int(opciones.get("muestras", 64))

LADO = 1536  # mapa de luz de la máquina

# Iguales que en materiales.ts
ESCALA_LUZ = 4.2
SOMBRA = (5.2, 3.0)  # metros de suelo alrededor de cada máquina
X, Z, ALTO = 4.5, 4.5, 3.4  # medio ancho, medio fondo y altura del plató
AVANCE = 0.12  # el carro, un poco abierto

if sys.platform == "win32":  # en segundo plano, Windows lo pondría en modo ahorro: cuatro veces más lento
    import ctypes

    ahorro = (ctypes.c_uint32 * 3)(1, 1, 0)
    ctypes.windll.kernel32.SetProcessInformation(ctypes.c_void_p(-1), 4, ahorro, 12)

bpy.ops.wm.read_factory_settings(use_empty=True)
escena = bpy.context.scene
escena.render.engine = "CYCLES"
pref = bpy.context.preferences.addons["cycles"].preferences
# Con un controlador de NVIDIA anterior al 580, Blender 5.3 pasa solo al procesador
pref.compute_device_type = opciones.get("grafica", "NONE")
pref.get_devices()
for d in pref.devices:
    d.use = d.type == pref.compute_device_type
escena.cycles.device = "GPU" if "grafica" in opciones else "CPU"
escena.render.threads_mode = "FIXED"
escena.render.threads = int(opciones.get("hilos", 12))
escena.cycles.max_bounces = 6
escena.cycles.diffuse_bounces = 4
escena.cycles.transparent_max_bounces = 6
escena.cycles.sample_clamp_indirect = 12

coleccion = escena.collection


def material(nombre, color, emite=0.0, brillo=None, metal=0.0):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    n = m.node_tree.nodes
    n.clear()
    salida = n.new("ShaderNodeOutputMaterial")
    if emite:
        s = n.new("ShaderNodeEmission")
        s.inputs["Color"].default_value = (*color, 1)
        s.inputs["Strength"].default_value = emite
    elif brillo is None:
        s = n.new("ShaderNodeBsdfDiffuse")
        s.inputs["Color"].default_value = (*color, 1)
    else:
        s = n.new("ShaderNodeBsdfPrincipled")
        s.inputs["Base Color"].default_value = (*color, 1)
        s.inputs["Roughness"].default_value = brillo
        s.inputs["Metallic"].default_value = metal
    m.node_tree.links.new(s.outputs[0], salida.inputs["Surface"])
    return m


def caja(nombre, desde, hasta, mat):
    """Caja en coordenadas del modelo (Y arriba)."""
    (x0, y0, z0), (x1, y1, z1) = desde, hasta
    v = [(x, -z, y) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    c = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    malla = bpy.data.meshes.new(nombre)
    malla.from_pydata(v, [], c)
    malla.materials.append(mat)
    malla.validate()
    o = bpy.data.objects.new(nombre, malla)
    coleccion.objects.link(o)
    return o


# ── El plató ──
PAGINA = (0.80, 0.765, 0.70)  # el crema de la web, como papel: la máquina recibe su rebote
pared = material("pared", PAGINA)
oscuro = material("oscuro", (0.02, 0.018, 0.016))
suelo = caja("suelo", (-X, -0.05, -Z), (X, 0, Z), pared)
caja("techo", (-X, ALTO, -Z), (X, ALTO + 0.05, Z), material("techo", (0.42, 0.40, 0.37)))
caja("lado-a", (-X - 0.05, 0, -Z), (-X, ALTO, Z), pared)
caja("lado-b", (X, 0, -Z), (X + 0.05, ALTO, Z), material("media", (0.5, 0.47, 0.42)))
caja("detras", (-X, 0, Z), (X, ALTO, Z + 0.05), pared)
caja("delante", (-X, 0, -Z - 0.05), (X, ALTO, -Z), material("sombra", (0.34, 0.31, 0.27)))  # la pared a espaldas de quien mira


def foco(nombre, centro, ancho, alto, hacia, fuerza, color=(1.0, 0.965, 0.915)):
    """Panel de luz con caída suave hacia los bordes, como una ventana de tela. Se ve en los reflejos."""
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    salida, luz, cara = n.new("ShaderNodeOutputMaterial"), n.new("ShaderNodeEmission"), n.new("ShaderNodeNewGeometry")
    uv, caida = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeTexGradient")
    corre = n.new("ShaderNodeMapping")
    corre.inputs["Location"].default_value = (-0.85, -0.85, 0)
    corre.inputs["Scale"].default_value = (1.7, 1.7, 1)
    caida.gradient_type = "SPHERICAL"
    rampa = n.new("ShaderNodeMapRange")
    rampa.inputs["To Min"].default_value, rampa.inputs["To Max"].default_value = fuerza * 0.5, fuerza * 1.15
    frente = n.new("ShaderNodeMath")
    frente.operation = "MULTIPLY"
    delante = n.new("ShaderNodeMath")
    delante.operation = "SUBTRACT"
    delante.inputs[0].default_value = 1
    l.new(uv.outputs["UV"], corre.inputs[0])
    l.new(corre.outputs[0], caida.inputs[0])
    l.new(caida.outputs[1], rampa.inputs[0])
    l.new(cara.outputs["Backfacing"], delante.inputs[1])
    l.new(rampa.outputs[0], frente.inputs[0])
    l.new(delante.outputs[0], frente.inputs[1])
    l.new(frente.outputs[0], luz.inputs["Strength"])
    luz.inputs["Color"].default_value = (*color, 1)
    l.new(luz.outputs[0], salida.inputs["Surface"])
    bpy.ops.mesh.primitive_plane_add(size=1)
    o = bpy.context.object
    o.name = nombre
    o.scale = (ancho, alto, 1)
    c, h = Vector((centro[0], -centro[2], centro[1])), Vector((hacia[0], -hacia[2], hacia[1]))
    o.location = c
    o.rotation_euler = (h - c).to_track_quat("Z", "Y").to_euler()
    o.data.materials.append(m)
    return o


F = lambda nombre, por_defecto: float(opciones.get(nombre, por_defecto))
# El principal, arriba y algo por delante; el lateral, a la izquierda de quien mira; y el grande de la
# esquina del fondo, justo donde la cámara ve reflejado el cuero: es el que le dibuja el brillo
foco("arriba", (0.5, 3.25, -0.5), 3.0, 1.8, (0.1, 0, 0), F("arriba", 15))
foco("lateral", (3.9, 1.75, -2.6), 1.7, 2.5, (0, 0.45, 0), F("lateral", 17), (1.0, 0.94, 0.86))
foco("fondo", (-2.7, 1.95, 3.35), 4.4, 1.5, (0, 0.6, 0), F("fondo", 13), (1.0, 0.98, 0.95))
# Banderas negras: sin ellas el acero, rodeado de crema, parece plástico gris
caja("bandera-a", (-4.3, 0.15, -2.9), (-4.26, 2.3, -1.3), oscuro)
caja("bandera-b", (1.5, 0.3, -4.34), (2.3, 2.6, -4.3), oscuro)
caja("bandera-c", (0.6, 0.0, 4.3), (3.6, 2.4, 4.34), oscuro)
caja("bandera-d", (-2.4, 0.3, -4.34), (-1.9, 2.6, -4.3), oscuro)
mundo = bpy.data.worlds.new("mundo")
escena.world = mundo
mundo.use_nodes = True
mundo.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)

# ── La máquina ──
antes = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(HORNO, "plano.glb"))
nuevos = [o for o in bpy.data.objects if o not in antes]
partes = {o.name: o for o in nuevos if o.type == "MESH"}
print("piezas:", {k: ([u.name for u in o.data.uv_layers], [m.name for m in o.data.materials], [a.name for a in o.data.color_attributes]) for k, o in partes.items()})
COLOR = {"madera": (0.62, 0.42, 0.27), "cuero": (0.0115, 0.0103, 0.0097), "acero": (0.5, 0.49, 0.47), "goma": (0.02, 0.02, 0.02), "aro": (0.4, 0.2, 0.1)}
FOTO = {"madera": (0.36, 0), "cuero": (0.42, 0), "acero": (0.28, 1), "goma": (0.5, 0), "aro": (0.35, 0)}


def viste(foto):
    for o in partes.values():
        for ranura in o.material_slots:
            tinta = ranura.material.name.split(".")[0].split("-")[0]
            m = bpy.data.materials.get(f"{tinta}-{foto}-{o.name}")
            if not m:
                brillo, metal = FOTO[tinta] if foto else (None, 0)
                color = (0.78, 0.76, 0.72) if foto and metal else COLOR[tinta]
                m = material(f"{tinta}-{foto}-{o.name}", color, brillo=brillo, metal=metal)
                n, l = m.node_tree.nodes, m.node_tree.links
                s = next(x for x in n if x.type in ("BSDF_DIFFUSE", "BSDF_PRINCIPLED"))
                if o.data.color_attributes and tinta == "goma":
                    c = n.new("ShaderNodeVertexColor")
                    c.layer_name = o.data.color_attributes[0].name
                    l.new(c.outputs[0], s.inputs[0])
            ranura.material = m


carro = partes["carro"]
raiz = carro
while raiz.parent and raiz.parent in nuevos:
    raiz = raiz.parent
carro.matrix_world = carro.matrix_world.copy()
carro.location.x -= AVANCE
muelles = [partes["muelle"]]
for k in (-2, -1, 1, 2):
    c = partes["muelle"].copy()
    c.location.y -= k * 0.075
    coleccion.objects.link(c)
    muelles.append(c)
# La espiral se dibuja en directo: aquí basta con su bulto
for k in range(-2, 3):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.0128, depth=0.7, vertices=20, location=(0.476, -k * 0.075, 0.338), rotation=(0, math.pi / 2, 0))
    bpy.context.object.data.materials.append(material("espiral", (0.42, 0.41, 0.4), brillo=0.25, metal=1.0) if toca("foto") else material("espiral", (0.4, 0.39, 0.38)))
    muelles.append(bpy.context.object)
maquina = [*partes.values(), *muelles]


def camara(giro, alto, lejos, mira, campo=24, aspecto=16 / 9):
    g, a = math.radians(giro), math.radians(alto)
    ojo = Vector((mira[0] + lejos * math.cos(a) * math.cos(g), -(mira[2] + lejos * math.cos(a) * math.sin(g)), mira[1] + lejos * math.sin(a)))
    c = bpy.data.cameras.new("camara")
    c.sensor_fit = "VERTICAL"
    c.angle = math.radians(campo)
    o = bpy.data.objects.new("camara", c)
    o.location = ojo
    o.rotation_euler = (Vector((mira[0], -mira[2], mira[1])) - ojo).to_track_quat("-Z", "Y").to_euler()
    coleccion.objects.link(o)
    escena.camera = o


if toca("foto"):
    viste(1)
    camara(*(float(x) for x in opciones.get("camara", "-50,16,5.2").split(",")), (0, 0.36, 0))
    r = escena.render
    r.resolution_x, r.resolution_y = (int(x) for x in opciones.get("talla", "800,450").split(","))
    escena.cycles.samples = int(opciones.get("muestras", 48))
    escena.cycles.use_denoising = True
    escena.view_settings.view_transform = "Khronos PBR Neutral"
    escena.view_settings.exposure = math.log2(float(opciones.get("exposicion", 0.52)))
    r.image_settings.file_format = "PNG"
    r.filepath = os.path.join(HORNO, opciones.get("salida", "foto") + ".png")
    bpy.ops.render.render(write_still=True)


def limpia(datos):
    """Quita el grano de un mapa con el mismo filtro que las fotos (Open Image Denoise)."""
    alto, ancho = datos.shape[:2]
    img = bpy.data.images.new("sucia", ancho, alto, float_buffer=True)
    img.colorspace_settings.name = "Non-Color"
    p = np.ones((alto, ancho, 4), np.float32)
    p[:, :, :3] = datos
    img.pixels.foreach_set(p.ravel())
    sucia = os.path.join(HORNO, "sucia.exr")
    img.file_format = "OPEN_EXR"
    img.save(filepath=sucia)
    img = bpy.data.images.load(sucia, check_existing=False)
    img.colorspace_settings.name = "Non-Color"
    mesa = bpy.data.scenes.new("mesa")
    mesa.render.engine = "CYCLES"
    mesa.cycles.samples = 1
    mesa.render.resolution_x, mesa.render.resolution_y = ancho, alto
    c = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
    mesa.collection.objects.link(c)
    mesa.camera = c
    arbol = bpy.data.node_groups.new("limpia", "CompositorNodeTree")
    arbol.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    entra, filtro, sale = arbol.nodes.new("CompositorNodeImage"), arbol.nodes.new("CompositorNodeDenoise"), arbol.nodes.new("NodeGroupOutput")
    entra.image = img
    arbol.links.new(entra.outputs[0], filtro.inputs[0])
    arbol.links.new(filtro.outputs[0], sale.inputs[0])
    mesa.compositing_node_group = arbol
    mesa.view_settings.view_transform = "Raw"
    mesa.render.image_settings.file_format = "OPEN_EXR"
    mesa.render.image_settings.color_depth = "32"
    mesa.render.filepath = os.path.join(HORNO, "limpia.exr")
    bpy.ops.render.render(write_still=True, scene="mesa")
    img = bpy.data.images.load(mesa.render.filepath, check_existing=False)
    img.colorspace_settings.name = "Non-Color"
    q = np.empty(ancho * alto * 4, np.float32)
    img.pixels.foreach_get(q)
    bpy.data.scenes.remove(mesa)
    return q.reshape(alto, ancho, 4)[:, :, :3].copy()


def hornea(objeto, ancho, alto, muestras, capa):
    """Luz difusa que recibe cada punto, sin su color: irradiancia / π."""
    img = bpy.data.images.new(f"luz-{objeto.name}", ancho, alto, float_buffer=True)
    img.colorspace_settings.name = "Non-Color"
    for ranura in objeto.material_slots:
        n = ranura.material.node_tree.nodes
        t = n.new("ShaderNodeTexImage")
        t.image = img
        n.active = t
    objeto.data.uv_layers.active = objeto.data.uv_layers[capa]
    bpy.ops.object.select_all(action="DESELECT")
    objeto.select_set(True)
    bpy.context.view_layer.objects.active = objeto
    escena.cycles.samples = muestras
    escena.cycles.use_denoising = False
    escena.render.bake.margin = 12
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=12, use_clear=True)
    p = np.empty(ancho * alto * 4, np.float32)
    img.pixels.foreach_get(p)
    return limpia(p.reshape(alto, ancho, 4)[:, :, :3])


def guarda(nombre, datos, calidad, mitad=False):
    alto, ancho = datos.shape[:2]
    img = bpy.data.images.new(nombre, ancho, alto)
    img.colorspace_settings.name = "Non-Color"
    p = np.ones((alto, ancho, 4), np.float32)
    p[:, :, :3] = np.clip(datos, 0, 1)
    img.pixels.foreach_set(p.ravel())
    if mitad:
        img.scale(ancho // 2, alto // 2)
    img.file_format = "WEBP"
    ruta = os.path.join(MODELOS, nombre + ".webp")
    img.save(filepath=ruta, quality=calidad)
    print(f"{nombre}.webp {os.path.getsize(ruta) / 1024:.0f} KB")


srgb = lambda x: np.where(x <= 0.0031308, x * 12.92, 1.055 * np.clip(x, 0, None) ** (1 / 2.4) - 0.055)

if toca("luz"):
    viste(0)
    for nombre in opciones.get("partes", "base,carro").split(","):
        l = hornea(partes[nombre], LADO, LADO, MUESTRAS, 1)
        print(nombre, "media", l[l > 0].mean(), "p99", np.percentile(l, 99), "máx", l.max())
        s = srgb(np.minimum(1, l / ESCALA_LUZ))
        guarda(f"luz-{nombre}", s, 84)
        guarda(f"luz-{nombre}-768", s, 86, mitad=True)

if toca("sombra"):
    viste(0)
    malla = bpy.data.meshes.new("cerca")
    a, f = SOMBRA[0] / 2, SOMBRA[1] / 2
    malla.from_pydata([(-a, -f, 0), (a, -f, 0), (a, f, 0), (-a, f, 0)], [], [(0, 1, 2, 3)])
    malla.materials.append(material("cerca", PAGINA))
    uv = malla.uv_layers.new(name="uv")
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[i].uv = c
    cerca = bpy.data.objects.new("cerca", malla)
    coleccion.objects.link(cerca)
    suelo.location.z = -0.004
    con = hornea(cerca, 780, 450, MUESTRAS * 2, 0)
    for o in maquina:
        o.hide_render = True
    sin = hornea(cerca, 780, 450, MUESTRAS * 2, 0)
    gris = lambda x: x.mean(axis=2, keepdims=True)
    razon = np.clip(gris(con) / np.maximum(gris(sin), 1e-4), 0, 1)
    print("sombra: mínimo", razon.min(), "borde", razon[:, -1].mean(), razon[:, 0].mean(), razon[0].mean(), razon[-1].mean())
    guarda("luz-sombra", np.repeat(razon, 3, 2), 90)

if toca("plato"):
    for o in maquina:
        o.hide_render = True
    c = bpy.data.cameras.new("todo")
    c.type = "PANO"
    c.panorama_type = "EQUIRECTANGULAR"
    o = bpy.data.objects.new("todo", c)
    o.location = (0, 0, 0.75)
    o.rotation_euler = (math.pi / 2, 0, -math.pi / 2)  # el centro de la imagen mira a +X
    coleccion.objects.link(o)
    escena.camera = o
    r = escena.render
    r.resolution_x, r.resolution_y = (int(x) for x in opciones.get("talla", "1024,512").split(","))
    escena.cycles.samples = int(opciones.get("muestras", 128))
    escena.cycles.use_denoising = True
    r.image_settings.file_format = "HDR"
    r.filepath = os.path.join(HORNO, "plato.hdr")
    bpy.ops.render.render(write_still=True)
