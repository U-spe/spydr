import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { server as wisp, logging } from "@mercuryworkshop/wisp-js/server";
import { scramjetPath } from "@mercuryworkshop/scramjet/path";
import { epoxyPath } from "@mercuryworkshop/epoxy-transport";
import { baremuxPath } from "@mercuryworkshop/bare-mux/node";

logging.set_level(logging.NONE);
Object.assign(wisp.options, {
  allow_udp_streams: false,
  dns_servers: ["1.1.1.3", "1.0.0.3"], // Cloudflare DNS that blocks malware and adult sites
});

const app = Fastify({
  serverFactory: (handler) =>
    createServer((req, res) => {
      handler(req, res);
    }).on("upgrade", (req, socket, head) => {
      if (req.url.endsWith("/wisp/")) wisp.routeRequest(req, socket, head);
      else socket.end();
    }),
});

const serve = (root, prefix) =>
  app.register(fastifyStatic, { root, prefix, decorateReply: false });
serve(fileURLToPath(new URL("./public/", import.meta.url)), "/");
serve(scramjetPath, "/scram/");
serve(epoxyPath, "/epoxy/");
serve(baremuxPath, "/baremux/");

const port = Number(process.env.PORT) || 8080;
await app.listen({ port, host: "0.0.0.0" });
console.log(`Open http://localhost:${port}`);
