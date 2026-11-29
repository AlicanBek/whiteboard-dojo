// Whiteboard Dojo MCP server (Streamable HTTP, stateless).
//
// One tool, create_diagram_board, turns a Mermaid definition into a link that opens the
// diagram on the whiteboard as editable shapes. The diagram goes in the link's #fragment,
// so nothing is stored here or on any server. Each request is handled on its own, which
// keeps it inside the Workers Free plan: going over that quota only fails requests.

const BOARD_URL = "https://www.whiteboarddojo.com/whiteboard/";
const SUPPORTED_PROTOCOLS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const MAX_BODY_BYTES = 64 * 1024;
const MAX_MERMAID_CHARS = 20000;
const MAX_TITLE_CHARS = 80;

const TOOL = {
  name: "create_diagram_board",
  title: "Create an editable diagram on Whiteboard Dojo",
  description:
    "Turn a Mermaid diagram into a link that opens it on Whiteboard Dojo, a free online whiteboard, " +
    "as real shapes and arrows the user can move, edit, export or draw on together with others. " +
    "Use it when the user wants a diagram they can edit rather than just look at: user flows, " +
    "flowcharts, system architecture, sequence diagrams, class diagrams. flowchart, sequenceDiagram " +
    "and classDiagram become editable shapes; other Mermaid types open as an image. The user needs " +
    "no account, and the diagram is never uploaded: it stays in the link and in their browser. " +
    "Give the user the returned link.",
  inputSchema: {
    type: "object",
    properties: {
      mermaid: {
        type: "string",
        description:
          "A complete Mermaid definition, for example \"flowchart LR\\n  A[Sign up] --> B{Verified?}\\n  B -- Yes --> C[Dashboard]\". " +
          "Prefer flowchart, sequenceDiagram or classDiagram. Keep labels short.",
      },
      title: {
        type: "string",
        description: "Short name for the board, up to 80 characters, for example \"Checkout flow\".",
      },
    },
    required: ["mermaid"],
    additionalProperties: false,
  },
  annotations: { readOnlyHint: true, openWorldHint: false, idempotentHint: true },
};

function boardLink(mermaid, title) {
  let link = `${BOARD_URL}#mermaid=${encodeURIComponent(mermaid)}`;
  if (title) link += `&title=${encodeURIComponent(title)}`;
  return link;
}

function result(id, value) {
  return { jsonrpc: "2.0", id, result: value };
}

function error(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

function toolError(id, message) {
  return result(id, { content: [{ type: "text", text: message }], isError: true });
}

function handle(message) {
  const { id, method, params } = message || {};
  // Notifications (no id) need no answer.
  if (id === undefined || id === null) return null;

  switch (method) {
    case "initialize": {
      const asked = params?.protocolVersion;
      return result(id, {
        protocolVersion: SUPPORTED_PROTOCOLS.includes(asked) ? asked : SUPPORTED_PROTOCOLS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "whiteboard-dojo", title: "Whiteboard Dojo", version: "1.0.0" },
        instructions:
          "Use create_diagram_board whenever the user wants a diagram they can edit. Write the diagram " +
          "in Mermaid, call the tool, and share the returned link with the user.",
      });
    }
    case "ping":
      return result(id, {});
    case "tools/list":
      return result(id, { tools: [TOOL] });
    case "tools/call": {
      if (params?.name !== TOOL.name) return error(id, -32602, `Unknown tool: ${params?.name}`);
      const mermaid = typeof params.arguments?.mermaid === "string" ? params.arguments.mermaid.trim() : "";
      const title = typeof params.arguments?.title === "string" ? params.arguments.title.trim().slice(0, MAX_TITLE_CHARS) : "";
      if (!mermaid) return toolError(id, "The mermaid argument is empty. Pass a complete Mermaid definition.");
      if (mermaid.length > MAX_MERMAID_CHARS) {
        return toolError(id, `The diagram is too long (${mermaid.length} characters, max ${MAX_MERMAID_CHARS}). Split it into smaller diagrams.`);
      }
      const link = boardLink(mermaid, title);
      return result(id, {
        content: [
          {
            type: "text",
            text:
              `Editable diagram link: ${link}\n\n` +
              "It opens on Whiteboard Dojo as a new board in the user's browser, with no sign-up. " +
              "They can rearrange it, export it, or click Share to edit it live with others.",
          },
        ],
        structuredContent: { url: link },
      });
    }
    default:
      return error(id, -32601, `Method not found: ${method}`);
  }
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version",
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...CORS } });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/") return Response.redirect("https://www.whiteboarddojo.com/ai/", 302);
    if (url.pathname !== "/mcp") return new Response("Not found", { status: 404 });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    // No server-initiated stream: this server only answers requests.
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST", ...CORS } });

    const length = Number(request.headers.get("Content-Length") || 0);
    if (length > MAX_BODY_BYTES) return json(error(null, -32600, "Request too large"), 413);
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return json(error(null, -32600, "Request too large"), 413);

    let body;
    try {
      body = JSON.parse(text);
    } catch {
      return json(error(null, -32700, "Parse error"), 400);
    }

    if (Array.isArray(body)) {
      const replies = body.map(handle).filter(Boolean);
      return replies.length ? json(replies) : new Response(null, { status: 202, headers: CORS });
    }
    const reply = handle(body);
    return reply ? json(reply) : new Response(null, { status: 202, headers: CORS });
  },
};
