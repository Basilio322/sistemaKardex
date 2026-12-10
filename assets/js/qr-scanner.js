/* ==================================================================
   Kardex Cole · Escáner de QR del estudiante (cámara, imagen y USB)
   ================================================================== */
(function () {
    'use strict';

    var modal = document.getElementById('modal-qr');
    if (!modal) return;

    var openBtns   = document.querySelectorAll('[data-qr-open]');
    var closeBtns  = modal.querySelectorAll('[data-qr-close]');
    var video      = modal.querySelector('[data-qr-video]');
    var viewport   = modal.querySelector('[data-qr-viewport]');
    var statusBox  = modal.querySelector('[data-qr-status]');
    var retryBtn   = modal.querySelector('[data-qr-retry]');
    var fileInput  = modal.querySelector('[data-qr-file]');
    var dropzone   = modal.querySelector('[data-qr-dropzone]');
    var manualIn   = modal.querySelector('[data-qr-manual]');
    var manualBtn  = modal.querySelector('[data-qr-manual-submit]');
    var form       = modal.querySelector('[data-qr-form]');
    var payloadIn  = modal.querySelector('[data-qr-payload]');

    var stream     = null;
    var rafId      = 0;
    var scanning   = false;
    var submitting = false;
    var lastScanAt = 0;
    var canvas     = document.createElement('canvas');
    var ctx        = canvas.getContext('2d', { willReadFrequently: true });
    var detector   = null;

    if ('BarcodeDetector' in window) {
        try {
            if (typeof window.BarcodeDetector.getSupportedFormats === 'function') {
                window.BarcodeDetector.getSupportedFormats().then(function (formats) {
                    if (formats && formats.indexOf('qr_code') !== -1) {
                        detector = new window.BarcodeDetector({ formats: ['qr_code'] });
                    }
                }).catch(function () {});
            } else {
                detector = new window.BarcodeDetector({ formats: ['qr_code'] });
            }
        } catch (e) {
            detector = null;
        }
    }

    function setStatus(text, type) {
        if (!statusBox) return;
        statusBox.textContent = text;
        statusBox.className = 'qr-status' + (type ? ' is-' + type : '');
    }

    function stopCamera() {
        scanning = false;
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
        }
        if (stream) {
            stream.getTracks().forEach(function (track) { track.stop(); });
            stream = null;
        }
        if (video) {
            video.srcObject = null;
        }
    }

    function submitQrPayload(rawText) {
        var text = (rawText || '').trim();
        if (!text || submitting || !form || !payloadIn) return;
        submitting = true;
        stopCamera();
        setStatus('QR detectado. Verificando estudiante...', 'ok');
        payloadIn.value = text;
        form.submit();
    }

    function decodeCanvas(sourceEl, width, height) {
        var maxSide = 960;
        var scale = Math.min(1, maxSide / Math.max(width, height));
        var w = Math.max(1, Math.round(width * scale));
        var h = Math.max(1, Math.round(height * scale));
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(sourceEl, 0, 0, w, h);

        if (window.KardexQR && typeof window.KardexQR.decode === 'function') {
            var imgData = ctx.getImageData(0, 0, w, h);
            var res = window.KardexQR.decode(imgData);
            if (res) return Promise.resolve(res);
        }

        if (detector) {
            return detector.detect(canvas).then(function (codes) {
                if (codes && codes.length && codes[0].rawValue) {
                    return codes[0].rawValue;
                }
                return null;
            }).catch(function () { return null; });
        }

        return Promise.resolve(null);
    }

    function scanLoop(now) {
        if (!scanning || submitting) return;

        if (video && video.readyState >= 2 && video.videoWidth > 0 && now - lastScanAt >= 120) {
            lastScanAt = now;
            decodeCanvas(video, video.videoWidth, video.videoHeight).then(function (text) {
                if (text && scanning && !submitting) {
                    submitQrPayload(text);
                }
            });
        }

        if (scanning && !submitting) {
            rafId = requestAnimationFrame(scanLoop);
        }
    }

    function startCamera() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            if (viewport) viewport.classList.add('is-unavailable');
            if (retryBtn) retryBtn.hidden = true;
            setStatus('Tu navegador no permite abrir la cámara aquí. Sube una imagen o captura del QR abajo.', 'warn');
            return;
        }

        stopCamera();
        if (viewport) viewport.classList.remove('is-unavailable');
        if (retryBtn) retryBtn.hidden = true;
        setStatus('Iniciando cámara...', '');

        navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' } },
            audio: false
        }).then(function (mediaStream) {
            if (modal.hasAttribute('hidden')) {
                mediaStream.getTracks().forEach(function (t) { t.stop(); });
                return;
            }
            stream = mediaStream;
            if (video) {
                video.srcObject = stream;
                video.play().catch(function () {});
            }
            scanning = true;
            setStatus('Apunta la cámara al código QR de la credencial del estudiante.', '');
            rafId = requestAnimationFrame(scanLoop);
        }).catch(function () {
            if (viewport) viewport.classList.add('is-unavailable');
            if (retryBtn) retryBtn.hidden = false;
            setStatus('No se pudo acceder a la cámara. Puedes habilitar el permiso, subir una imagen del QR o usar un lector USB.', 'warn');
        });
    }

    function handleImageFile(file) {
        if (!file) return;
        setStatus('Leyendo código QR de la imagen...', '');

        var reader = new FileReader();
        reader.onload = function (ev) {
            var img = new Image();
            img.onload = function () {
                decodeCanvas(img, img.naturalWidth || img.width, img.naturalHeight || img.height)
                    .then(function (text) {
                        if (text) {
                            submitQrPayload(text);
                        } else {
                            setStatus('No se encontró un código QR legible en esa imagen. Prueba con una toma más nítida.', 'error');
                        }
                    });
            };
            img.onerror = function () {
                setStatus('No se pudo cargar el archivo de imagen seleccionado.', 'error');
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    }

    function openModal() {
        submitting = false;
        modal.removeAttribute('hidden');
        document.body.style.overflow = 'hidden';
        startCamera();
    }

    function closeModal() {
        stopCamera();
        modal.setAttribute('hidden', '');
        document.body.style.overflow = '';
    }

    openBtns.forEach(function (btn) {
        btn.addEventListener('click', function (e) {
            e.preventDefault();
            openModal();
        });
    });

    closeBtns.forEach(function (btn) {
        btn.addEventListener('click', function (e) {
            e.preventDefault();
            closeModal();
        });
    });

    modal.addEventListener('click', function (e) {
        if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !modal.hasAttribute('hidden')) {
            closeModal();
        }
    });

    if (retryBtn) {
        retryBtn.addEventListener('click', startCamera);
    }

    if (fileInput) {
        fileInput.addEventListener('change', function () {
            if (fileInput.files && fileInput.files[0]) {
                handleImageFile(fileInput.files[0]);
                fileInput.value = '';
            }
        });
    }

    if (dropzone) {
        ['dragenter', 'dragover'].forEach(function (evName) {
            dropzone.addEventListener(evName, function (e) {
                e.preventDefault();
                dropzone.classList.add('is-dragover');
            });
        });
        ['dragleave', 'drop'].forEach(function (evName) {
            dropzone.addEventListener(evName, function (e) {
                e.preventDefault();
                dropzone.classList.remove('is-dragover');
            });
        });
        dropzone.addEventListener('drop', function (e) {
            var files = e.dataTransfer && e.dataTransfer.files;
            if (files && files[0]) handleImageFile(files[0]);
        });
    }

    if (manualBtn && manualIn) {
        manualBtn.addEventListener('click', function () {
            var val = manualIn.value.trim();
            if (!val) {
                setStatus('Escanea con lector USB o pega el contenido del QR.', 'warn');
                manualIn.focus();
                return;
            }
            submitQrPayload(val);
        });
        manualIn.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                manualBtn.click();
            }
        });
    }
})();
