/**
 * Cloudflare Worker: AI Proxy (Ultimate Stable Version)
 * 协议：全透明转发 OpenAI 兼容模式 (适配 Qwen 顶级联网参数)
 */
export default {
    async fetch(request, env, ctx) {
        if (request.method === "OPTIONS") {
            return new Response(null, {
                headers: {
                    "Access-Control-Allow-Origin": "*",
                    "Access-Control-Allow-Methods": "POST, OPTIONS",
                    "Access-Control-Allow-Headers": "Content-Type, Authorization",
                },
            });
        }

        if (request.method !== "POST") {
            return new Response("Method Not Allowed", { status: 405 });
        }

        try {
            const body = await request.json();
            const modelName = body.model || "";
            const isQwen = modelName.includes("qwen");

            // 统一使用官方最稳定的兼容端点 (兼容 qwen-plus 的 enable_search 参数)
            const targetUrl = isQwen
                ? "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions"
                : "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

            const apiKey = isQwen ? env.QWEN_API_KEY : env.GEMINI_API_KEY;

            console.log(`[Worker Proxy] Routing ${modelName}. Transmitting body as-is.`);

            const apiResponse = await fetch(targetUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${apiKey}`,
                },
                body: JSON.stringify(body), 
            });

            // 获取 API 响应内容
            const responseData = await apiResponse.arrayBuffer();
            
            // 构造带 CORS 头的响应返回给浏览器
            return new Response(responseData, {
                status: apiResponse.status,
                headers: {
                    "Content-Type": "application/json",
                    "Access-Control-Allow-Origin": "*",
                },
            });

        } catch (err) {
            return new Response(JSON.stringify({ error: err.message }), {
                status: 500,
                headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
            });
        }
    },
};
