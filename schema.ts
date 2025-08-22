export const schema = `#graphql
    type Usuario {
        id: ID!,
        name: String!,
        iban: String!,
        account_number: String!,
        bank: Banco!
    },
    type Banco {
        id: ID!,
        name: String!,
        usuarios: [Usuario!]!
    },
    type Query {
        getUsuarios(name: String): [Usuario!]!,
        getUsuario(id: ID!): Usuario,
        getBancos: [Banco!]!
    },
    type Mutation {
        addUsuario(name: String!, iban: String!): Usuario!,
        addBanco(name: String!): Banco!,
        deleteUsuario(iban: String!): Boolean!
    }
`