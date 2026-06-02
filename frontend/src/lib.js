// Use relative paths in development (proxied through Vite)
// Use full URL in production
export const apibaseurl = import.meta.env.DEV ? "" : "http://localhost:8000";
export const imgurl = import.meta.env.BASE_URL;
export async function callApi(reqMethod, apiUrl, jsonData, formData, responseHandler, jwtToken = "")
{
    const headers = {};
    if (jsonData) headers["Content-Type"] = "application/json";
    if (jwtToken) headers["Token"] = jwtToken;

    const options = {
        method: reqMethod,
        headers: Object.keys(headers).length ? headers : undefined
    };

    // Only attach a body for non-GET/HEAD requests
    if (reqMethod && !["GET", "HEAD"].includes(reqMethod.toUpperCase())) {
        options.body = jsonData ? JSON.stringify(jsonData) : formData ? formData : undefined;
    }

    try {
        const res = await fetch(apiUrl, options);
        if (!res.ok) {
            const text = await res.text().catch(() => "");
            console.warn(`callApi: ${reqMethod} ${apiUrl} returned ${res.status}`, text);
            // Try to parse JSON error body if present
            try {
                const errJson = JSON.parse(text || "null");
                responseHandler(errJson);
            } catch {
                responseHandler({ code: res.status, message: text });
            }
            return;
        }

        const contentType = res.headers.get("content-type") || "";
        let data = null;
        if (contentType.includes("application/json")) {
            data = await res.json();
        } else {
            data = await res.text();
        }

        if (typeof responseHandler === "function")
            responseHandler(data);
    } catch (err) {
        console.error("callApi fetch failed", err);
        if (typeof responseHandler === "function")
            responseHandler({ code: 0, message: err.message || String(err) });
    }
}