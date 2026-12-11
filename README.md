# Generala Argentina

Aplicación web progresiva (PWA) para anotar partidas de Generala desde el teléfono o la computadora. Tiene una interfaz pensada para móviles, una estética inspirada en los colores argentinos y una planilla de puntajes para jugar con amigos.

## Funcionalidades

- Agregar y quitar jugadores, y cambiar entre sus planillas.
- Cargar puntajes válidos para cada categoría:

  | Categoría | Puntajes permitidos |
  | --- | --- |
  | Unos | 0, 1, 2, 3, 4 o 5 |
  | Doses | 0, 2, 4, 6, 8 o 10 |
  | Treses | 0, 3, 6, 9, 12 o 15 |
  | Cuatros | 0, 4, 8, 12, 16 o 20 |
  | Cincos | 0, 5, 10, 15, 20 o 25 |
  | Seises | 0, 6, 12, 18, 24 o 30 |
  | Escalera | 0, 20 o 25* |
  | Full | 0, 30 o 35* |
  | Póker | 0, 40 o 45* |
  | Generala | 0, 50 o 55* |
  | Doble Generala | 0, 50 o 55* |

  `*` identifica el puntaje de jugada servida. El 0 también cuenta como categoría completada.
- Calcular automáticamente el total de cada jugador.
- Mostrar el podio al completar las 11 categorías de todos los jugadores, con ganador, puntajes y empates.
- Compartir el resultado: enviar el podio por WhatsApp o compartir/descargar una imagen para publicar, por ejemplo, en una historia de Instagram. Las opciones disponibles dependen del teléfono y del navegador.
- Guardar la partida en el navegador para continuar más tarde.
- Usar la aplicación sin conexión después de la primera carga, gracias al service worker.
- Instalarla en teléfonos compatibles como una PWA.

## Cómo usarla

1. Abrí la aplicación y cargá los puntajes de cada jugador.
2. Elegí `0` cuando no corresponda anotar puntos; una categoría vacía todavía no está completada.
3. Al completar toda la planilla, revisá el podio y elegí una opción para compartir el resultado.
4. Usá **Nueva partida** para borrar los puntajes y conservar los jugadores para otra ronda.

La información se guarda localmente en el navegador del dispositivo. No se sincroniza automáticamente entre dispositivos.

## Instalar en el teléfono

- **Android:** abrí el sitio en Chrome y elegí **Instalar aplicación** o **Agregar a pantalla principal** en el menú del navegador.
- **iPhone:** abrí el sitio en Safari, tocá **Compartir** y seleccioná **Agregar a pantalla de inicio**.

La instalación requiere acceder al sitio mediante HTTPS, como en GitHub Pages.

## Ejecutar localmente

No requiere dependencias ni un proceso de compilación. Desde la carpeta del proyecto, iniciá un servidor local:

```bash
python3 -m http.server 8000
```

Después visitá <http://localhost:8000>. Servirla por HTTP en `localhost` permite probar también las funciones de PWA y el service worker.

## Publicación

El workflow de GitHub Actions en `.github/workflows/deploy.yml` valida los archivos estáticos y publica el sitio en GitHub Pages cuando hay un push a `main` o al ejecutarlo manualmente. En la configuración del repositorio, seleccioná **GitHub Actions** como fuente de publicación de Pages.

## Tecnologías

HTML, CSS y JavaScript sin dependencias externas. La aplicación incluye un manifiesto PWA, un service worker y recursos gráficos propios.
