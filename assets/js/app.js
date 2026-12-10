/* ==================================================================
   Kardex Cole Â· Interacciones ligeras (sin librerÃ­as externas)
   ================================================================== */

(function () {
    'use strict';

    /* ------------------------- MenÃº lateral ------------------------- */
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    const menuToggle = document.getElementById('menuToggle');

    function setSidebar(open) {
        if (!sidebar || !backdrop) return;
        sidebar.classList.toggle('open', open);
        backdrop.classList.toggle('show', open);
        document.body.style.overflow = open ? 'hidden' : '';
    }

    if (menuToggle) {
        menuToggle.addEventListener('click', function () {
            setSidebar(!sidebar.classList.contains('open'));
        });
    }

    if (backdrop) {
        backdrop.addEventListener('click', function () {
            setSidebar(false);
        });
    }

    if (sidebar) {
        sidebar.querySelectorAll('a.nav-link').forEach(function (link) {
            link.addEventListener('click', function () {
                if (window.matchMedia('(max-width: 980px)').matches) setSidebar(false);
            });
        });
    }

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') setSidebar(false);
    });

    window.addEventListener('resize', function () {
        if (window.matchMedia('(min-width: 981px)').matches) setSidebar(false);
    });

    /* --------------------- Mostrar / ocultar clave ------------------ */
    document.querySelectorAll('[data-toggle-password]').forEach(function (button) {
        button.addEventListener('click', function () {
            const target = document.querySelector(button.getAttribute('data-toggle-password'));
            if (!target) return;

            const mostrar = target.type === 'password';
            target.type = mostrar ? 'text' : 'password';
            button.setAttribute('aria-label', mostrar ? 'Ocultar contraseÃ±a' : 'Mostrar contraseÃ±a');
            button.setAttribute('aria-pressed', mostrar ? 'true' : 'false');

            const open = button.querySelector('.icon-eye');
            const closed = button.querySelector('.icon-eye-off');
            if (open && closed) {
                open.style.display = mostrar ? 'none' : '';
                closed.style.display = mostrar ? '' : 'none';
            }
        });
    });

    /* ----------------------- Confirmar borrado ---------------------- */
    document.querySelectorAll('form[data-confirm]').forEach(function (form) {
        form.addEventListener('submit', function (event) {
            if (!window.confirm(form.getAttribute('data-confirm'))) {
                event.preventDefault();
            }
        });
    });

    /* ------------------- SelecciÃ³n de permisos ---------------------- */
    document.querySelectorAll('[data-perm-group]').forEach(function (group) {
        const toggle = group.querySelector('[data-perm-all]');
        const boxes = Array.from(group.querySelectorAll('input[type="checkbox"]')).filter(function (box) {
            return !box.disabled;
        });

        boxes.forEach(function (box) {
            box.addEventListener('change', function () {
                const option = box.closest('.perm-option');
                if (option) option.classList.toggle('is-checked', box.checked);
            });
        });

        if (toggle && boxes.length) {
            toggle.addEventListener('click', function () {
                const activar = boxes.some(function (box) { return !box.checked; });

                boxes.forEach(function (box) {
                    box.checked = activar;
                    const option = box.closest('.perm-option');
                    if (option) option.classList.toggle('is-checked', activar);
                });

                toggle.textContent = activar ? 'Quitar todos' : 'Seleccionar todos';
            });
        }
    });

    /* ---------------- Buscador de estudiantes (apoderados) ---------- */
    document.querySelectorAll('[data-student-picker]').forEach(function (picker) {
        const input = picker.querySelector('[data-picker-input]');
        const hidden = picker.querySelector('[data-picker-value]');
        const results = picker.querySelector('[data-picker-results]');
        const clear = picker.querySelector('[data-picker-clear]');
        const endpoint = picker.getAttribute('data-endpoint');

        if (!input || !hidden || !results || !endpoint) return;

        let timer = null;
        let request = 0;
        let items = [];
        let active = -1;
        let typed = input.value;
        let completion = null;
        let allowCompletion = true;

        function normalizar(texto) {
            return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        }

        function updateClear() {
            if (clear) clear.hidden = hidden.value === '' && input.value === '';
        }

        function close() {
            results.hidden = true;
            results.innerHTML = '';
            input.setAttribute('aria-expanded', 'false');
            items = [];
            active = -1;
        }

        function selectItem(item) {
            hidden.value = String(item.id);
            input.value = item.label;
            typed = item.label;
            completion = null;
            updateClear();
            close();
            input.focus();
        }

        /* Completa el texto con la primera sugerencia y deja seleccionado
           solo lo que falta escribir. */
        function applyCompletion(data, query) {
            completion = null;

            if (!data.length) return;

            const sugerencia = data[0];

            if (!normalizar(sugerencia.label).startsWith(normalizar(query))) return;

            completion = sugerencia;
            input.value = sugerencia.label;
            input.setSelectionRange(query.length, sugerencia.label.length);
        }

        function render(data, query, permitirCompletar) {
            results.innerHTML = '';
            items = data;
            active = -1;

            if (!data.length) {
                const empty = document.createElement('div');
                empty.className = 'picker-empty';
                empty.textContent = 'Sin coincidencias. Prueba con otros datos.';
                results.appendChild(empty);
            } else {
                data.forEach(function (item, index) {
                    const option = document.createElement('button');
                    option.type = 'button';
                    option.className = 'picker-option';
                    option.setAttribute('role', 'option');
                    option.dataset.index = String(index);

                    const name = document.createElement('span');
                    name.className = 'picker-option-name';
                    name.textContent = item.label;

                    const meta = document.createElement('span');
                    meta.className = 'picker-option-meta';
                    meta.textContent = 'RUDE: ' + item.rude + (item.ci ? ' Â· CI: ' + item.ci : '');

                    option.appendChild(name);
                    option.appendChild(meta);
                    option.addEventListener('mousedown', function (event) { event.preventDefault(); });
                    option.addEventListener('click', function () { selectItem(item); });
                    results.appendChild(option);
                });
            }

            if (permitirCompletar) applyCompletion(data, query);

            results.hidden = false;
            input.setAttribute('aria-expanded', 'true');
        }

        function search(permitirCompletar) {
            const query = typed.trim();

            if (query.length < 2) {
                close();
                return;
            }

            const current = ++request;

            fetch(endpoint + '?q=' + encodeURIComponent(query), {
                headers: { Accept: 'application/json' }
            })
                .then(function (response) {
                    if (!response.ok) throw new Error('request');
                    return response.json();
                })
                .then(function (payload) {
                    if (current !== request) return;
                    render(payload.resultados || [], query, permitirCompletar);
                })
                .catch(function () {
                    if (current === request) close();
                });
        }

        function move(delta) {
            const options = Array.from(results.querySelectorAll('.picker-option'));
            if (!options.length) return;

            active = (active + delta + options.length) % options.length;

            options.forEach(function (option, index) {
                option.classList.toggle('is-active', index === active);
            });
            options[active].scrollIntoView({ block: 'nearest' });
        }

        input.addEventListener('input', function () {
            const permitirCompletar = allowCompletion;

            typed = input.value;
            completion = null;
            hidden.value = '';
            allowCompletion = true;
            updateClear();
            window.clearTimeout(timer);
            timer = window.setTimeout(function () { search(permitirCompletar); }, 150);
        });

        input.addEventListener('focus', function () {
            if (!hidden.value && !completion && typed.trim().length >= 2 && results.hidden) search(true);
        });

        input.addEventListener('keydown', function (event) {
            if (event.key === 'Backspace' || event.key === 'Delete') allowCompletion = false;

            if (event.key === 'ArrowDown') {
                event.preventDefault();
                move(1);
            } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                move(-1);
            } else if (event.key === 'Enter' && !results.hidden && items.length) {
                event.preventDefault();
                selectItem(items[active >= 0 ? active : 0]);
            } else if (event.key === 'Tab' && completion && !results.hidden) {
                event.preventDefault();
                selectItem(completion);
            } else if (event.key === 'Escape') {
                if (completion) {
                    input.value = typed;
                    completion = null;
                    input.setSelectionRange(input.value.length, input.value.length);
                }
                close();
            }
        });

        if (clear) {
            clear.addEventListener('click', function () {
                input.value = '';
                typed = '';
                completion = null;
                hidden.value = '';
                updateClear();
                close();
                input.focus();
            });
        }

        picker.addEventListener('focusout', function (event) {
            if (picker.contains(event.relatedTarget)) return;

            if (hidden.value === '' && completion) {
                if (input.value === completion.label) {
                    /* El texto visible ya es el nombre completo: se acepta. */
                    hidden.value = String(completion.id);
                    typed = completion.label;
                } else {
                    input.value = typed;
                    input.setSelectionRange(input.value.length, input.value.length);
                }

                completion = null;
                updateClear();
            }

            close();
        });

        document.addEventListener('click', function (event) {
            if (!picker.contains(event.target)) close();
        });

        updateClear();
    });

    /* ------------- Vista previa del cÃ³digo de estudiante -------------- */
    document.querySelectorAll('[data-code-preview]').forEach(function (output) {
        const form = output.closest('form');
        if (!form) return;

        const nombres = form.querySelector('[name="nombres"]');
        const paterno = form.querySelector('[name="apellido_paterno"]');
        const materno = form.querySelector('[name="apellido_materno"]');
        const fecha = form.querySelector('[name="fecha_nacimiento"]');

        if (!nombres || !paterno || !materno || !fecha) return;

        function iniciales(texto) {
            return (texto || '')
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                .toUpperCase()
                .replace(/[^A-Z\s]/g, '')
                .split(/\s+/)
                .filter(Boolean)
                .map(function (palabra) { return palabra.charAt(0); })
                .join('');
        }

        function actualizar() {
            const ini = (iniciales(nombres.value) + iniciales(paterno.value) + iniciales(materno.value))
                .slice(0, 8);
            const valorFecha = fecha.value.replace(/-/g, '');

            output.value = /^\d{8}$/.test(valorFecha) ? ini + valorFecha : '';
        }

        [nombres, paterno, materno, fecha].forEach(function (campo) {
            campo.addEventListener('input', actualizar);
            campo.addEventListener('change', actualizar);
        });
    });

    /* --------- BÃºsqueda de estudiante por cÃ³digo (apoderados) --------- */
    document.querySelectorAll('[data-student-code]').forEach(function (box) {
        const input = box.querySelector('[data-code-input]');
        const button = box.querySelector('[data-code-search]');
        const output = box.querySelector('[data-code-output]');
        const message = box.querySelector('[data-code-message]');
        const picker = box.querySelector('[data-student-picker]');

        if (!input || !button || !output || !message || !picker) return;

        const hidden = picker.querySelector('[data-picker-value]');
        const pickerInput = picker.querySelector('[data-picker-input]');
        const pickerClear = picker.querySelector('[data-picker-clear]');
        const endpoint = picker.getAttribute('data-endpoint') || 'buscar_estudiantes.php';

        function mostrarMensaje(texto, tipo) {
            message.textContent = texto;
            message.className = 'lookup-message' + (tipo ? ' is-' + tipo : '');
            message.hidden = false;
        }

        function limpiarMensaje() {
            message.hidden = true;
            message.textContent = '';
        }

        function limpiarSeleccion() {
            if (hidden) hidden.value = '';
            if (pickerInput) pickerInput.value = '';
            if (pickerClear) pickerClear.hidden = true;
            output.value = '';
        }

        function fechaLegible(fecha) {
            if (!fecha) return '';
            const partes = fecha.split('-');
            return partes.length === 3 ? partes[2] + '/' + partes[1] + '/' + partes[0] : fecha;
        }

        function buscar() {
            const codigo = input.value.trim();

            if (codigo.length < 4) {
                limpiarSeleccion();
                mostrarMensaje('Escribe el cÃ³digo completo del estudiante.', 'error');
                input.focus();
                return;
            }

            button.disabled = true;
            limpiarMensaje();

            fetch(endpoint + '?codigo=' + encodeURIComponent(codigo), {
                headers: { 'Accept': 'application/json' }
            })
                .then(function (response) { return response.json(); })
                .then(function (data) {
                    const item = (data.resultados || [])[0];

                    if (!item) {
                        limpiarSeleccion();
                        mostrarMensaje('No se encontrÃ³ un estudiante activo con ese cÃ³digo.', 'error');
                        return;
                    }

                    if (item.tiene_apoderado) {
                        limpiarSeleccion();
                        mostrarMensaje('Ese estudiante ya tiene un apoderado registrado.', 'error');
                        return;
                    }

                    if (hidden) hidden.value = String(item.id);
                    if (pickerInput) pickerInput.value = item.label;
                    if (pickerClear) pickerClear.hidden = false;

                    const datos = [item.label, 'RUDE: ' + item.rude];

                    if (item.ci) datos.push('CI: ' + item.ci);
                    if (item.fecha_nacimiento) datos.push('Nac.: ' + fechaLegible(item.fecha_nacimiento));

                    output.value = datos.join(' Â· ');
                    mostrarMensaje('Estudiante encontrado y listo para registrar al apoderado.', 'ok');
                })
                .catch(function () {
                    limpiarSeleccion();
                    mostrarMensaje('No se pudo buscar el cÃ³digo. IntÃ©ntalo nuevamente.', 'error');
                })
                .then(function () {
                    button.disabled = false;
                });
        }

        button.addEventListener('click', buscar);

        input.addEventListener('keydown', function (event) {
            if (event.key === 'Enter') {
                event.preventDefault();
                buscar();
            }
        });

        input.addEventListener('input', function () {
            if (!message.hidden) limpiarMensaje();
        });
    });

    /* ------------------------- Mensajes flash ----------------------- */
    const flash = document.querySelector('[data-flash]');

    function dismissFlash(element) {
        element.style.transition = 'opacity .3s ease, transform .3s ease';
        element.style.opacity = '0';
        element.style.transform = 'translateY(-6px)';
        window.setTimeout(function () { element.remove(); }, 320);
    }

    if (flash) {
        flash.querySelectorAll('[data-dismiss]').forEach(function (button) {
            button.addEventListener('click', function () { dismissFlash(flash); });
        });

        window.setTimeout(function () {
            if (document.body.contains(flash)) dismissFlash(flash);
        }, 6000);
    }
})();

/* ==================================================================
   Modal · Sistema de formularios en ventana emergente
   ================================================================== */
(function () {
    'use strict';

    function getBasePath() {
        return window.location.pathname.split('?')[0];
    }

    function cerrarModal(overlay) {
        var closeLink = overlay && overlay.querySelector('[data-modal-close][href]');
        if (closeLink) {
            window.location.href = closeLink.getAttribute('href');
            return;
        }
        window.location.href = getBasePath();
    }

    /* Inicializar todos los modales de la página */
    document.querySelectorAll('.modal-overlay').forEach(function (overlay) {
        if (overlay.hasAttribute('data-modal-client')) return;

        /* Clic en el fondo oscuro → cerrar */
        overlay.addEventListener('click', function (e) {
            if (e.target === overlay) cerrarModal(overlay);
        });

        /* Botones con [data-modal-close] → cerrar */
        overlay.querySelectorAll('[data-modal-close]').forEach(function (btn) {
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                cerrarModal(overlay);
            });
        });

        /* Auto-focus al primer campo editable */
        if (!overlay.hasAttribute('hidden')) {
            var first = overlay.querySelector(
                'input:not([type=hidden]):not([readonly]), select, textarea'
            );
            if (first) setTimeout(function () { first.focus(); }, 80);
        }
    });

    /* Escape → cerrar modal abierto */
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            var open = document.querySelector('.modal-overlay:not([hidden]):not([data-modal-client])');
            if (open) cerrarModal(open);
        }
    });

})();
