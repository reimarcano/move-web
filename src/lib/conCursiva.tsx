/* «Una paz *increíble*» → la palabra clave, en la cursiva de los títulos */
export const conCursiva = (texto: string) => texto.split("*").map((parte, i) => (i % 2 ? <em key={i}>{parte}</em> : parte));
