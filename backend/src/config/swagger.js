import swaggerJsdoc from 'swagger-jsdoc'

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'RiftArena API',
      version: '1.0.0',
      description: 'API REST pour la plateforme e-sport RiftArena — League of Legends',
    },
    servers: [
      { url: 'http://localhost:3000', description: 'Développement' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            username: { type: 'string' },
            mail: { type: 'string', format: 'email' },
            role: { type: 'string', enum: ['PLAYER', 'ADMIN'] },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        Team: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            tag: { type: 'string' },
            game: { type: 'string', enum: ['LEAGUE_OF_LEGENDS'] },
            owner: { $ref: '#/components/schemas/User' },
            memberCount: { type: 'integer' },
          },
        },
        Tournament: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            format: { type: 'string', enum: ['SINGLE_ELIMINATION', 'DOUBLE_ELIMINATION'] },
            seriesFormat: { type: 'string', enum: ['BO1', 'BO3', 'BO5'] },
            max_teams: { type: 'integer' },
            status: { type: 'string', enum: ['UPCOMING', 'ONGOING', 'FINISHED', 'CANCELLED'] },
            start_date: { type: 'string', format: 'date-time' },
            end_time: { type: 'string', format: 'date-time' },
          },
        },
        ProfilPlayer: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            puuid: { type: 'string' },
            role: { type: 'string', enum: ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'] },
            rank: { type: 'string' },
            team_id: { type: 'integer', nullable: true },
          },
        },
        Error: {
          type: 'object',
          properties: {
            message: { type: 'string' },
          },
        },
      },
    },
    tags: [
      { name: 'Auth', description: 'Authentification' },
      { name: 'Users', description: 'Gestion des utilisateurs' },
      { name: 'Teams', description: 'Gestion des équipes' },
      { name: 'Profil', description: 'Profils joueur League of Legends' },
      { name: 'Rosters', description: 'Rosters des équipes' },
      { name: 'Tournaments', description: 'Tournois' },
      { name: 'Registration', description: 'Inscriptions aux tournois' },
      { name: 'Matches', description: 'Matchs' },
      { name: 'Requests', description: 'Demandes de rejoindre une équipe' },
    ],
  },
  apis: ['./src/routes/*.js'],
}

export const swaggerSpec = swaggerJsdoc(options)