# Script para generar todas las páginas de listado basándose en el template de usuarios.html
# Uso: .\generar-paginas.ps1

$pagesDir = Join-Path $PSScriptRoot "pages"
$templateFile = Join-Path $pagesDir "usuarios.html"

if (-Not (Test-Path $templateFile)) {
    Write-Host "❌ Template usuarios.html no encontrado" -ForegroundColor Red
    exit 1
}

$template = Get-Content $templateFile -Raw

# Definición de páginas a generar
$paginas = @(
    @{
        nombre = "estudiantes"
        titulo = "Lista de niños/niñas"
        descripcion = "Administra el registro de estudiantes del colegio."
        grupoActivo = "datos"
        tabla = @"
                            <tr>
                                <td>1</td>
                                <td><strong>García Pérez, Juan Carlos</strong></td>
                                <td>RUDE-2024-001</td>
                                <td>12345678</td>
                                <td>EST-JP-15012015</td>
                                <td>15/01/2015</td>
                                <td><span class="badge badge-success">Activo</span></td>
                                <td class="col-actions">
                                    <button class="btn-icon" title="Editar" onclick="alert('Versión estática')">
                                        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                            <path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>
                                        </svg>
                                    </button>
                                    <button class="btn-icon btn-icon-danger" title="Eliminar" onclick="if(confirm('¿Eliminar estudiante?')) alert('Sin funcionalidad')">
                                        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                            <path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>
                                        </svg>
                                    </button>
                                </td>
                            </tr>
"@
        thead = @"
                            <tr>
                                <th>ID</th>
                                <th>Nombre completo</th>
                                <th>RUDE</th>
                                <th>CI</th>
                                <th>Código</th>
                                <th>Fecha nac.</th>
                                <th>Estado</th>
                                <th class="col-actions">Acciones</th>
                            </tr>
"@
    },
    @{
        nombre = "apoderados"
        titulo = "Lista de padres/tutores"
        descripcion = "Administra los datos de padres de familia y tutores."
        grupoActivo = "datos"
        tabla = @"
                            <tr>
                                <td>1</td>
                                <td><strong>García López, María Elena</strong></td>
                                <td>87654321</td>
                                <td>Madre</td>
                                <td>García Pérez, Juan Carlos</td>
                                <td>70123456</td>
                                <td class="col-actions">
                                    <button class="btn-icon" title="Editar" onclick="alert('Versión estática')">
                                        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                            <path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>
                                        </svg>
                                    </button>
                                    <button class="btn-icon btn-icon-danger" title="Eliminar" onclick="if(confirm('¿Eliminar apoderado?')) alert('Sin funcionalidad')">
                                        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                            <path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>
                                        </svg>
                                    </button>
                                </td>
                            </tr>
"@
        thead = @"
                            <tr>
                                <th>ID</th>
                                <th>Nombre completo</th>
                                <th>CI</th>
                                <th>Parentesco</th>
                                <th>Estudiante</th>
                                <th>Celular</th>
                                <th class="col-actions">Acciones</th>
                            </tr>
"@
    },
    @{
        nombre = "docentes"
        titulo = "Lista de docentes"
        descripcion = "Administra el registro de profesores del colegio."
        grupoActivo = "personal"
        tabla = @"
                            <tr>
                                <td>1</td>
                                <td><strong>Martínez Silva, Roberto</strong></td>
                                <td>11223344</td>
                                <td>Matemática, Física</td>
                                <td>75111222</td>
                                <td><span class="badge badge-success">Activo</span></td>
                                <td class="col-actions">
                                    <button class="btn-icon" title="Editar" onclick="alert('Versión estática')">
                                        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                            <path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>
                                        </svg>
                                    </button>
                                    <button class="btn-icon btn-icon-danger" title="Eliminar" onclick="if(confirm('¿Eliminar docente?')) alert('Sin funcionalidad')">
                                        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                            <path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>
                                        </svg>
                                    </button>
                                </td>
                            </tr>
"@
        thead = @"
                            <tr>
                                <th>ID</th>
                                <th>Nombre completo</th>
                                <th>CI</th>
                                <th>Materias</th>
                                <th>Teléfono</th>
                                <th>Estado</th>
                                <th class="col-actions">Acciones</th>
                            </tr>
"@
    },
    @{
        nombre = "materias"
        titulo = "Lista de materias"
        descripcion = "Administra el catálogo de materias por nivel educativo."
        grupoActivo = "personal"
        tabla = @"
                            <tr>
                                <td>1</td>
                                <td>MAT-001</td>
                                <td>Matemática</td>
                                <td><span class="badge">Primaria</span></td>
                                <td><span class="badge badge-success">Activo</span></td>
                                <td class="col-actions">
                                    <button class="btn-icon" title="Editar" onclick="alert('Versión estática')">
                                        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                            <path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>
                                        </svg>
                                    </button>
                                    <button class="btn-icon btn-icon-danger" title="Eliminar" onclick="if(confirm('¿Eliminar materia?')) alert('Sin funcionalidad')">
                                        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                            <path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>
                                        </svg>
                                    </button>
                                </td>
                            </tr>
"@
        thead = @"
                            <tr>
                                <th>ID</th>
                                <th>Código</th>
                                <th>Nombre</th>
                                <th>Nivel</th>
                                <th>Estado</th>
                                <th class="col-actions">Acciones</th>
                            </tr>
"@
    },
    @{
        nombre = "asesorias"
        titulo = "Lista de asesorías"
        descripcion = "Administra las asesorías de curso asignadas."
        grupoActivo = "personal"
        tabla = @"
                            <tr>
                                <td>1</td>
                                <td><strong>Martínez Silva, Roberto</strong></td>
                                <td>Primaria - A</td>
                                <td><span class="badge badge-success">Activo</span></td>
                                <td class="col-actions">
                                    <button class="btn-icon btn-icon-danger" title="Eliminar" onclick="if(confirm('¿Eliminar asesoría?')) alert('Sin funcionalidad')">
                                        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                            <path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>
                                        </svg>
                                    </button>
                                </td>
                            </tr>
"@
        thead = @"
                            <tr>
                                <th>ID</th>
                                <th>Docente</th>
                                <th>Curso</th>
                                <th>Estado</th>
                                <th class="col-actions">Acciones</th>
                            </tr>
"@
    },
    @{
        nombre = "inscripciones"
        titulo = "Lista de inscripciones"
        descripcion = "Administra las inscripciones de estudiantes por gestión."
        grupoActivo = "general"
        tabla = @"
                            <tr>
                                <td>1</td>
                                <td><strong>García Pérez, Juan Carlos</strong></td>
                                <td>Gestión 2024</td>
                                <td>Primaria - A</td>
                                <td>01/02/2024</td>
                                <td><span class="badge badge-success">Activo</span></td>
                                <td class="col-actions">
                                    <button class="btn-icon" title="Editar" onclick="alert('Versión estática')">
                                        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                            <path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>
                                        </svg>
                                    </button>
                                    <button class="btn-icon" title="Ver credencial" onclick="alert('Versión estática')">
                                        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                            <rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16c.4-1.6 1.7-2.5 3.2-2.5s2.8.9 3.2 2.5"/><path d="M15 10h3M15 13.5h3"/>
                                        </svg>
                                    </button>
                                </td>
                            </tr>
"@
        thead = @"
                            <tr>
                                <th>ID</th>
                                <th>Estudiante</th>
                                <th>Gestión</th>
                                <th>Curso</th>
                                <th>Fecha</th>
                                <th>Estado</th>
                                <th class="col-actions">Acciones</th>
                            </tr>
"@
    },
    @{
        nombre = "gestion"
        titulo = "Gestión escolar"
        descripcion = "Administra los períodos escolares (gestiones)."
        grupoActivo = "general"
        tabla = @"
                            <tr>
                                <td>1</td>
                                <td><strong>Gestión 2024</strong></td>
                                <td>01/02/2024</td>
                                <td>31/12/2024</td>
                                <td><span class="badge badge-success">Abierta</span></td>
                                <td class="col-actions">
                                    <button class="btn btn-sm btn-outline" onclick="alert('Versión estática')">Cerrar</button>
                                </td>
                            </tr>
"@
        thead = @"
                            <tr>
                                <th>ID</th>
                                <th>Nombre</th>
                                <th>Fecha inicio</th>
                                <th>Fecha fin</th>
                                <th>Estado</th>
                                <th class="col-actions">Acciones</th>
                            </tr>
"@
    },
    @{
        nombre = "roles"
        titulo = "Roles y permisos"
        descripcion = "Configura roles y sus permisos de acceso."
        grupoActivo = "usuarios"
        tabla = @"
                            <tr>
                                <td>1</td>
                                <td><strong>Administrador</strong></td>
                                <td><span class="badge badge-primary">Sistema</span></td>
                                <td>Acceso completo al sistema</td>
                                <td class="col-actions">
                                    <button class="btn btn-sm btn-outline" disabled>Solo lectura</button>
                                </td>
                            </tr>
                            <tr>
                                <td>2</td>
                                <td><strong>Secretaria</strong></td>
                                <td><span class="badge">Personalizado</span></td>
                                <td>Gestión de estudiantes e inscripciones</td>
                                <td class="col-actions">
                                    <button class="btn btn-sm btn-outline" onclick="alert('Versión estática')">Editar permisos</button>
                                </td>
                            </tr>
"@
        thead = @"
                            <tr>
                                <th>ID</th>
                                <th>Nombre</th>
                                <th>Tipo</th>
                                <th>Descripción</th>
                                <th class="col-actions">Acciones</th>
                            </tr>
"@
    },
    @{
        nombre = "kardex"
        titulo = "Kardex"
        descripcion = "Registra observaciones del estudiante por trimestre."
        grupoActivo = "general"
        tabla = @"
                            <tr>
                                <td>1</td>
                                <td><strong>García Pérez, Juan Carlos</strong></td>
                                <td>EST-JP-15012015</td>
                                <td>Primaria - A</td>
                                <td>Trimestre 1</td>
                                <td>Matemática</td>
                                <td class="col-actions">
                                    <button class="btn btn-sm btn-outline" onclick="alert('Versión estática')">Ver/Editar</button>
                                    <button class="btn btn-sm btn-primary" onclick="alert('Versión estática')">PDF</button>
                                </td>
                            </tr>
"@
        thead = @"
                            <tr>
                                <th>ID</th>
                                <th>Estudiante</th>
                                <th>Código</th>
                                <th>Curso</th>
                                <th>Trimestre</th>
                                <th>Materia</th>
                                <th class="col-actions">Acciones</th>
                            </tr>
"@
    }
)

Write-Host "🔨 Generando páginas estáticas..." -ForegroundColor Cyan
Write-Host ""

foreach ($pagina in $paginas) {
    $output = $template
    
    # Reemplazar título y meta
    $output = $output -replace '<title>Lista de usuarios · Kardex Cole</title>', "<title>$($pagina.titulo) · Kardex Cole</title>"
    
    # Reemplazar header de página
    $output = $output -replace '<h2>Lista de usuarios</h2>', "<h2>$($pagina.titulo)</h2>"
    $output = $output -replace '<p>Administra las cuentas de acceso al sistema.</p>', "<p>$($pagina.descripcion)</p>"
    
    # Reemplazar clase active del sidebar
    $output = $output -replace 'href="usuarios.html" class="active"', "href=`"$($pagina.nombre).html`""
    $output = $output -replace 'href="usuarios.html"', "href=`"$($pagina.nombre).html`" class=`"active`""
    
    # Reemplazar grupo activo del sidebar según corresponda
    if ($pagina.grupoActivo -ne "usuarios") {
        # Quitar active del grupo usuarios
        $output = $output -replace '<!-- Grupo: Usuarios -->\s+<div class="sidebar-group">\s+<button class="sidebar-group-trigger is-active" type="button" aria-expanded="true"', 
            "<!-- Grupo: Usuarios -->`n            <div class=`"sidebar-group`">`n                <button class=`"sidebar-group-trigger`" type=`"button`" aria-expanded=`"false`""
        $output = $output -replace '(<button class="sidebar-group-trigger is-active"[^>]+data-sidebar-toggle>[^<]+<span class="sidebar-group-trigger-content">[^<]+<svg[^>]+>[^<]+</svg>\s+Usuarios)', 
            '$1'.Replace('is-active', '').Replace('true', 'false')
        $output = $output -replace '(Usuarios[^<]+</span>[^<]+</button>\s+<div class="sidebar-submenu is-open" style="max-height: 500px;">)', 
            '$1'.Replace('is-open', '').Replace(' style="max-height: 500px;"', '')
    }
    
    # Reemplazar tabla
    $output = $output -replace '(?s)<thead>.*?</thead>', "<thead>`n$($pagina.thead)                        </thead>"
    $output = $output -replace '(?s)<tbody>.*?</tbody>', "<tbody>`n$($pagina.tabla)                        </tbody>"
    
    # Guardar archivo
    $outputFile = Join-Path $pagesDir "$($pagina.nombre).html"
    $output | Out-File -FilePath $outputFile -Encoding UTF8
    
    Write-Host "✅ $($pagina.nombre).html" -ForegroundColor Green
}

Write-Host ""
Write-Host "🎉 Todas las páginas generadas exitosamente" -ForegroundColor Green
Write-Host "📂 Ubicación: $pagesDir" -ForegroundColor Cyan
