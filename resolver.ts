import { Collection, ObjectId } from 'mongodb';
import { APIIBAN, BancoModel, UsuarioModel } from "./types.ts";
import { GraphQLError } from 'graphql';

// Tipos a modo de contexto y parametros
type Contexto = {
    colectionUsuarios: Collection<UsuarioModel>,
    colectionBancos: Collection<BancoModel>
}

type GetUsuariosParams = {
    name: string,
}

type GetUsuarioParams = {
    id: string
}

type AddUsuarioParams = {
    name: string,
    iban: string,
}

type AddBancoParams = {
    name: string,
}

type DeleteUsuarioParams = {
    iban: string,
}

export const resolvers = {
    Query: {
        // Obtengo todos los usuarios pudiendo filtrar por nombre
        getUsuarios: async (_: unknown, params: GetUsuariosParams, contexto: Contexto): Promise<UsuarioModel[]> => {
            const usuarios = await contexto.colectionUsuarios.find(params).toArray();
            return usuarios;
        },
        // Obtengo un usuario por su ID
        getUsuario: async (_: unknown, params: GetUsuarioParams, contexto: Contexto): Promise<UsuarioModel | null> => {
            const usuario = await contexto.colectionUsuarios.findOne({_id: new ObjectId(params.id)});
            return usuario;
        },
        // Obtengo todos los bancos
        getBancos: async (_: unknown, __: unknown, contexto: Contexto): Promise<BancoModel[]> => {
            const bancos = await contexto.colectionBancos.find().toArray();
            return bancos;
        }
    },

    Mutation: {
        // Agrego un nuevo usuario
        addUsuario: async (_: unknown, params: AddUsuarioParams, contexto: Contexto): Promise<UsuarioModel> => {
            const API_KEY = Deno.env.get("API_KEY");
            if(!API_KEY) throw new GraphQLError("Falta la API KEY de la API Ninja");

            const {name, iban} = params;

            // Compruebo si el IBAN ya existe
            const ExistsIBAN = await contexto.colectionUsuarios.countDocuments({iban});
            if(ExistsIBAN >= 1) throw new GraphQLError("El IBAN introducido ya existe");

            // Llamo a la API Ninja para obtener el IBAN
            const url = `https://api.api-ninjas.com/v1/iban?iban=${iban}`;
            const data = await fetch(url, {
                headers: {
                    'X-Api-Key': API_KEY,
                }
            });
            if(data.status !== 200) throw new GraphQLError("Error al extraer la data de la API Ninja");

            const response: APIIBAN = await data.json();
            const bank_name = response.bank_name;
            const account_number = response.account_number;

            // Compruebo si el banco existe
            const bank = await contexto.colectionBancos.findOne({name: bank_name});
            if(!bank) throw new GraphQLError("El banco introducido no existe en la BBDD");
            const banco_id = new ObjectId(bank._id)

            // Inserto el nuevo usuario en la base de datos
            const {insertedId} = await contexto.colectionUsuarios.insertOne({
                name,
                iban,
                account_number,
                bank
            });

            // Creo el objeto usuario para poder añadirlo al array de usuarios del banco
            const usuario: UsuarioModel = {
                _id: insertedId,
                name,
                iban,
                account_number,
                bank
            }

            await contexto.colectionBancos.updateOne(
                {_id: banco_id},
                {$push: {usuarios: usuario}},
            );

            return usuario;
            
        },
        // Agrego un nuevo banco
        addBanco: async (_: unknown, params: AddBancoParams, contexto: Contexto): Promise<BancoModel> => {
            const {name} = params;
            const ExistsName = await contexto.colectionBancos.countDocuments({name});

            // Compruebo si el nombre ya existe
            if(ExistsName >= 1) throw new GraphQLError("El nombre introducido ya existe");
            const usuarios: UsuarioModel[] = []

            // Creo el nuevo banco en la base de datos
            const {insertedId} = await contexto.colectionBancos.insertOne({
                name,
                usuarios,
            });

            return {
                _id: insertedId,
                name,
                usuarios
            }
        },
        // Elimino un usuario
        deleteUsuario: async (_: unknown, params: DeleteUsuarioParams, contexto: Contexto): Promise<boolean> => {
            const {deletedCount} = await contexto.colectionUsuarios.deleteOne({iban: params.iban});
            return deletedCount === 1;
        }
    },

    // Por cada usuario se transforma el _id a string
    Usuario: {
        id: (parent: UsuarioModel): string => parent._id!.toString(),
    },
    // Por cada banco se transforma el _id a string
    Banco: {
        id: (parent: BancoModel): string => parent._id!.toString(),
    },
}