/* oxlint-disable no-underscore-dangle, unicorn/consistent-function-scoping, unicorn/prefer-add-event-listener */
// Tempel snippet ini di Console browser setelah login & role dipilih, SEBELUM klik Redeem.
// Payload /gift/exchange akan otomatis disalin ke clipboard setelah request tertangkap.
// Refresh halaman dulu jika interceptor versi lama masih aktif.
(() => {
    if (window.__spHooked) {
        console.info("[SP] Interceptor sudah aktif. Refresh halaman dulu untuk memasang versi baru.");
        return;
    }
    window.__spHooked = true;
    const MATCH = /\/gift\/exchange(?:[?#]|$)/;

    const toObj = b => {
        try {
            if (b == null) return null;
            if (typeof b === "string") {
                try {
                    return JSON.parse(b);
                } catch {
                    return Object.fromEntries(new URLSearchParams(b));
                }
            }
            if (b instanceof URLSearchParams || b instanceof FormData) return Object.fromEntries(b);
        } catch {}
        return null;
    };

    const toast = (msg, ok = true) => {
        const el = document.createElement("div");
        el.textContent = msg;
        el.style.cssText = `position:fixed;z-index:2147483647;bottom:20px;right:20px;padding:10px 14px;border-radius:8px;font:14px system-ui,sans-serif;color:#fff;background:${ok ? "#2e7d32" : "#c62828"};box-shadow:0 2px 8px rgba(0,0,0,.3)`;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 4000);
    };

    const legacyCopy = text => {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;top:-9999px;opacity:0";
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try {
            ok = document.execCommand("copy");
        } catch {}
        ta.remove();
        return ok;
    };

    const tryCopy = async text => {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {}
        return legacyCopy(text);
    };

    const showButton = text => {
        document.getElementById("__spCopyBtn")?.remove();
        const btn = document.createElement("button");
        btn.id = "__spCopyBtn";
        btn.textContent = "📋 Salin payload Silver Palace";
        btn.style.cssText =
            "position:fixed;z-index:2147483647;bottom:20px;right:20px;padding:12px 16px;border:0;border-radius:8px;font:600 14px system-ui,sans-serif;color:#fff;background:#1565c0;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.3)";
        btn.onclick = async () => {
            const ok = await tryCopy(text);
            btn.remove();
            toast(
                ok
                    ? "✓ Payload disalin. Tempel ke bot."
                    : "✗ Gagal menyalin. Jalankan copy(JSON.stringify(window.__spPayload)) di Console.",
                ok
            );
        };
        document.body.appendChild(btn);
    };

    const save = async (obj, via) => {
        if (!obj || typeof obj !== "object") {
            console.warn("[SP] Request tertangkap, tapi body tidak terbaca.");
            return;
        }
        window.__spPayload = obj;
        console.info(`[SP] Payload tertangkap via ${via}. Field: ${Object.keys(obj).join(", ")}`);
        const text = JSON.stringify(obj);
        if (await tryCopy(text)) {
            console.info("[SP] ✓ Otomatis disalin ke clipboard. Tempel ke bot.");
            toast("✓ Payload disalin ke clipboard. Tempel ke bot.");
        } else {
            console.warn("[SP] Clipboard diblokir browser. Klik tombol biru di pojok kanan bawah halaman.");
            showButton(text);
        }
    };

    const origFetch = window.fetch;
    window.fetch = function (input, init) {
        try {
            const url = (input && input.url) || String(input);
            if (MATCH.test(url)) {
                if (init && "body" in init) save(toObj(init.body), "fetch");
                else if (input instanceof Request)
                    input
                        .clone()
                        .text()
                        .then(t => save(toObj(t), "fetch"))
                        .catch(() => {});
            }
        } catch {}
        return origFetch.apply(this, arguments);
    };

    const XP = XMLHttpRequest.prototype;
    const origOpen = XP.open,
        origSend = XP.send;
    XP.open = function (method, url) {
        this.__spUrl = String(url);
        return origOpen.apply(this, arguments);
    };
    XP.send = function (body) {
        try {
            if (MATCH.test(this.__spUrl || "")) save(toObj(body), "XHR");
        } catch {}
        return origSend.apply(this, arguments);
    };

    console.info(
        "[SP] Interceptor aktif. Isi kode apa saja (boleh kode dummy), lalu klik Redeem. Payload akan otomatis disalin."
    );
})();
