# Kardex Cole - Versión Estática

Versión **HTML/CSS/JS puro** del sistema Kardex Cole para **demostración visual** sin funcionalidad backend.

## 📋 Descripción

Esta es una **copia fiel de la interfaz** del sistema original, convertida a HTML estático para:
- ✅ Demos y presentaciones
- ✅ Portafolio y capturas de pantalla
- ✅ Testing de UI/UX sin servidor
- ✅ Prototipos rápidos

**⚠️ Importante:** Esta versión NO tiene funcionalidad backend. Todos los formularios y botones están deshabilitados o muestran alertas informativas.

---

## 📂 Estructura

```
estatico/
├── index.html              # Pantalla de bienvenida
├── login.html              # Formulario de acceso administrativo
├── guest.html              # Vista de invitado (padres)
├── assets/
│   ├── css/
│   │   ├── style.css       # Estilos principales (copiados del original)
│   │   └── diferente.css   # Estilos complementarios
│   ├── js/
│   │   ├── app.js          # JavaScript del sistema
│   │   ├── qr-decoder.js   # Decodificador QR
│   │   └── qr-scanner.js   # Scanner QR
│   └── img/
│       ├── escudo.png
│       ├── escudocerradura.png
│       └── favicon.svg
└── pages/
    └── dashboard.html      # Panel de control con sidebar
```

---

## 🚀 Cómo usar

### Vista previa local

```bash
# Con PHP (XAMPP)
cd c:\xampp\htdocs\kardexcole\estatico
php -S localhost:8000

# Con Python 3
cd c:\xampp\htdocs\kardexcole\estatico
python -m http.server 8000

# Con Node.js (http-server)
cd c:\xampp\htdocs\kardexcole\estatico
npx http-server -p 8000
```

Luego abre: `http://localhost:8000`

### Vista directa en navegador

También puedes abrir `index.html` directamente en tu navegador (doble clic), aunque algunos navegadores pueden tener restricciones con rutas relativas.

---

## 🎨 Pantallas incluidas

| Pantalla | Archivo | Descripción |
|----------|---------|-------------|
| **Bienvenida** | `index.html` | Pantalla inicial con opciones Admin/Invitado |
| **Login** | `login.html` | Formulario de acceso (admin/docente) |
| **Invitado** | `guest.html` | Consulta de kardex para padres |
| **Dashboard** | `pages/dashboard.html` | Panel de control con sidebar y estadísticas |

### Pantallas pendientes (pueden agregarse):
- `pages/usuarios.html` - CRUD de usuarios
- `pages/estudiantes.html` - CRUD de estudiantes
- `pages/apoderados.html` - CRUD de padres/tutores
- `pages/docentes.html` - CRUD de docentes
- `pages/materias.html` - CRUD de materias
- `pages/asesorias.html` - CRUD de asesorías
- `pages/inscripciones.html` - CRUD de inscripciones
- `pages/kardex.html` - Kardex de observaciones
- `pages/gestion.html` - Gestión escolar
- `pages/roles.html` - Roles y permisos

---

## ✨ Características

### ✅ Lo que funciona:
- Navegación entre pantallas
- Sidebar con acordeón de grupos
- Toggle del menú móvil
- Mostrar/ocultar contraseña
- Responsive design completo
- Estilos CSS idénticos al original

### ❌ Lo que NO funciona (esperado):
- Formularios (no envían datos)
- Autenticación/login
- Base de datos
- CRUD operations
- Generación de PDFs
- Scanner QR (solo alerta)

---

## 🎯 Uso recomendado

### Para capturas de pantalla:
1. Abre cada pantalla en el navegador
2. Usa DevTools (F12) para simular dispositivos móviles
3. Toma capturas con `Win + Shift + S` o herramientas de captura

### Para demos:
1. Inicia servidor local
2. Navega por las pantallas como si fuera el sistema real
3. Explica que es una versión estática sin backend

### Para testing UI:
1. Modifica `assets/css/style.css` para probar cambios de diseño
2. Los cambios se reflejan inmediatamente al recargar
3. No necesitas PHP ni MySQL

---

## 🔄 Comparación con la versión original

| Aspecto | Original (PHP) | Estática (HTML) |
|---------|----------------|-----------------|
| **Backend** | PHP 8.2 + MySQL | Ninguno |
| **Frontend** | PHP templates | HTML puro |
| **Autenticación** | ✅ Funcional | ❌ Simulada |
| **CRUD** | ✅ Funcional | ❌ Solo UI |
| **Base de datos** | ✅ MySQL | ❌ Ninguna |
| **Estilos** | Idénticos | Idénticos |
| **JavaScript** | Idéntico | Idéntico |
| **Responsive** | ✅ | ✅ |

---

## 📝 Notas importantes

### CSS y JS
- Los archivos CSS y JS son **copias exactas** del sistema original
- **No modificar** `style.css` o `diferente.css` si quieres mantener la fidelidad visual
- El archivo `app.js` puede tener funciones que requieren backend; algunas no funcionarán

### Iconos
- Todos los iconos SVG están inline (no dependen de librerías externas)
- Son los mismos definidos en `app/helpers/icons.php` del original

### Imágenes
- Escudo y favicon son copias del original
- Si agregas más pantallas, asegúrate de que las rutas sean relativas

### Rutas
- **Index, login, guest:** `href="archivo.html"` o `href="pages/archivo.html"`
- **Dashboard y páginas internas:** `href="../archivo.html"` o `href="archivo.html"`

---

## 🛠️ Agregar más pantallas

Para agregar una página CRUD (ej. usuarios.html):

1. **Copia la estructura del dashboard:**
   ```bash
   copy pages\dashboard.html pages\usuarios.html
   ```

2. **Ajusta el contenido:**
   - Cambia el título (`<title>`)
   - Actualiza la clase `active` del sidebar
   - Reemplaza el contenido de `.app-content`

3. **Agrega tabla o formulario estático:**
   ```html
   <div class="data-table">
       <table>
           <thead>
               <tr>
                   <th>ID</th>
                   <th>Nombre</th>
                   <th>Acciones</th>
               </tr>
           </thead>
           <tbody>
               <tr>
                   <td>1</td>
                   <td>Usuario Demo</td>
                   <td>
                       <button class="btn btn-sm">Editar</button>
                   </td>
               </tr>
           </tbody>
       </table>
   </div>
   ```

---

## 🐛 Troubleshooting

### Los estilos no cargan
- Verifica que las rutas sean correctas: `../assets/css/style.css` para páginas en `/pages`
- Abre DevTools (F12) → Network para ver errores 404

### El sidebar no se abre en móvil
- El JavaScript `app.js` debe estar cargado
- Verifica la consola (F12) por errores JavaScript

### Las imágenes no aparecen
- Verifica que existan en `assets/img/`
- Rutas deben ser relativas: `../assets/img/` para páginas en `/pages`

---

## 📧 Soporte

Esta versión estática es una **demostración visual** del sistema. Para la versión funcional completa, consulta el proyecto principal en `c:\xampp\htdocs\kardexcole\`.

---

## 🎉 Hecho

¡Ahora tienes una versión estática completa para demos y presentaciones!

**Desarrollado por:** Jaime Basilio Gutierrez Mamani
