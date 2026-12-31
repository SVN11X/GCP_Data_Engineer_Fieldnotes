[Read this page in English](README.en.md)

# Google Cloud Data Engineer Fieldnotes

Un sitio web para estudiar, en español o en inglés, el examen Professional Data Engineer de Google Cloud. No es oficial ni está respaldado por Google.

**[Abrir el sitio](https://svn11x.github.io/GCP_Data_Engineer_Fieldnotes/)**

![La portada del sitio en español, con botones para empezar desde el principio, repasar o hacer un diagnóstico.](docs/images/capture-site.es.svg)

## La idea en un minuto

Quieres rendir ese examen y no sabes por dónde partir. La documentación de Google Cloud es muy extensa y está escrita sobre todo para quien ya conoce el tema.

1. **🧭 Elige.** Empiezas desde el principio, haces un repaso rápido o un diagnóstico de 10 preguntas.
2. **📖 Lee.** Son 52 lecciones cortas, cada una con una situación y la idea que conviene recordar.
3. **✍️ Practica.** Respondes preguntas y armas un examen de ensayo con tiempo.
4. **🔁 Vuelve.** El navegador guarda tu avance para que sigas donde quedaste.

## Palabras que vas a encontrar

| Palabra | Qué significa |
| --- | --- |
| Certificación | Un examen que entrega un título sobre un tema. |
| Google Cloud | Los computadores y programas que Google arrienda por internet. |
| SQL | El lenguaje para hacer preguntas a una base de datos. |
| Glosario | Una lista de palabras con su significado. |
| Terminal | La ventana donde se dan órdenes con texto. |

## Inicio rápido

Para estudiar basta con [abrir el sitio](https://svn11x.github.io/GCP_Data_Engineer_Fieldnotes/). No pide crear una cuenta.

Para probar cambios en tu equipo necesitas [Git](https://git-scm.com/downloads) y [Node.js](https://nodejs.org/) 22 o superior, el programa que construye el sitio. Escribe esto en una terminal:

```bash
git clone https://github.com/SVN11X/GCP_Data_Engineer_Fieldnotes
cd GCP_Data_Engineer_Fieldnotes
npm ci
npm run build
npm run preview
```

La última línea muestra en la terminal la dirección que debes abrir en el navegador.

## Un paso más: qué pasa por dentro

![El contenido se guarda en archivos, un programa lo revisa y arma las páginas, y el sitio se publica para estudiar en el navegador.](docs/images/how-it-works.es.svg)

El contenido se guarda en archivos, un programa lo revisa y arma las páginas, y el sitio se publica gratis en GitHub Pages. No hay un servidor propio detrás. Además de las lecciones hay laboratorios para hacer en tu propia cuenta de Google Cloud, tarjetas de servicios y un glosario de 466 términos.

## Para profundizar

Estos documentos están en inglés, salvo la guía de instalación.

| Si quieres | Lee |
| --- | --- |
| Ver todo lo que trae y sus reglas | [Referencia](docs/reference.md) |
| Entender el código | [Cómo funciona](docs/how-it-works.md) |
| Saber cómo se revisa el contenido | [Revisión del conocimiento](docs/knowledge-review.md) |
| Conocer los créditos | [Créditos](docs/credits.md) |
| Aplicar una entrega anterior | [Instalación](docs/installation.md) |

## Contribuir

Abre un [issue](https://github.com/SVN11X/GCP_Data_Engineer_Fieldnotes/issues), una nota pública para avisar de un error o proponer un cambio.

## Licencia

El código usa la licencia [MIT](LICENSE). El contenido original del sitio usa [CC BY 4.0](LICENSES/CC-BY-4.0.txt), que permite reutilizarlo si das crédito. Las 349 preguntas importadas, su traducción y sus 25 imágenes no entran en esas licencias. Tampoco las marcas y la documentación de Google.
