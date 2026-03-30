/**
 * Cloudflare Worker: AI API Proxy
 * 功能：隐藏 API Key、支持跨域 (CORS)、多模型智能路由 (Qwen/Gemini)
 */

export default {
  async fetch(request, env, ctx) {
    // 1. 处理 CORS 预检请求 (OPTIONS)
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
          "Access-Control-Max-Age": "86400",
        },
      });
    }

    // 只允许 POST 请求
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    try {
      // 解析请求体以获取模型名称
      const body = await request.json();
      const modelName = body.model || "";
      
      const isQwen = modelName.includes("qwen");
      
      // 从 Worker 环境变量中获取 Key
      const apiKey = isQwen ? env.QWEN_API_KEY : env.GEMINI_API_KEY;
      const targetUrl = isQwen 
        ? "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions"
        : "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

      console.log(`[Worker Proxy] Routing to ${isQwen ? 'Qwen' : 'Gemini'}...`);

      // 2. 转发请求到真实的 AI 服务端
      const response = await fetch(targetUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
      });

      // 3. 构造带 CORS 头的响应返回给浏览器
      const newResponse = new Response(response.body, response);
      newResponse.headers.set("Access-Control-Allow-Origin", "*");
      return newResponse;

    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    }
  },
};
