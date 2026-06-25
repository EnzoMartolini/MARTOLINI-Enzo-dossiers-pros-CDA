import { prisma } from '../prisma/prisma.js'

const fetch_champions = async () => {
    const champ = await fetch("https://ddragon.leagueoflegends.com/cdn/14.24.1/data/en_US/champion.json")
    return champ.json()
}

const champions = await fetch_champions()
const data = Object.values(champions.data)

for (const champion of data) {
    try {     
        await prisma.champion.upsert({
            where: { riot_id: champion.id },
            update: { name: champion.name, img_url: `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${champion.id}_0.jpg`},
            create: { riot_id: champion.id , name: champion.name, img_url: `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${champion.id}_0.jpg`}
        })
    } catch (error) {
        console.error(error)
    }
}

await prisma.$disconnect()