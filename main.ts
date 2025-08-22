import { MongoClient } from 'mongodb';
import { BancoModel, UsuarioModel } from "./types.ts";
import { schema } from "./schema.ts";
import { resolvers } from "./resolver.ts";
import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "npm:@apollo/server/standalone";

const MONGO_URL = Deno.env.get("MONGO_URL");
if(!MONGO_URL) throw new Error("Falta proporcionar la URL del driver de MongoDB");

const clienteMongo = new MongoClient(MONGO_URL);
await clienteMongo.connect();

console.info("MongoDB conectado");

const db = clienteMongo.db("financiero");
const colectionUsuarios = db.collection<UsuarioModel>("usuarios");
const colectionBancos = db.collection<BancoModel>("bancos");

// Configuro el servidor Apollo
const server = new ApolloServer({
  typeDefs: schema,
  resolvers,
});

// Inicio el servidor
const { url } = await startStandaloneServer(server, {
  context: async () => ({
      colectionUsuarios,
      colectionBancos
  }),
  listen: { port: 8000 },
});
  
console.info(`Server running on: ${url}`);