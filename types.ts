import { OptionalId, ObjectId } from 'mongodb';

// Define el modelo de usuario para la base de datos MongoDB. OptionalId permite que el _id sea opcional al crear nuevos documentos
export type UsuarioModel = OptionalId<{
    name: string,
    iban: string,
    account_number: string,
    bank: BancoModel
}>

// Define el modelo de banco para la base de datos MongoDB. OptionalId permite que el _id sea opcional al crear nuevos documentos
export type BancoModel = OptionalId<{
    name: string,
    usuarios: UsuarioModel[]
}>

// Define la estructura de respuesta de la API de validación de IBAN
export type APIIBAN = {
    bank_name: string,
    bank_code: string,
    account_number: string,
    valid: boolean
}