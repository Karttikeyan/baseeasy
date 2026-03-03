import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    "accountAssociation": {
        "header": "eyJmaWQiOjM0MTAxMywidHlwZSI6ImN1c3RvZHkiLCJrZXkiOiIweEFDM2E4OUVBOWRBNTY3ZTg2RTk3RkVlODE1YjkwYjgwNGRkMmZjNTUifQ",
        "payload": "eyJkb21haW4iOiJ2YXVsdGNyZWF0b3IueHl6In0",
        "signature": "cC1gdSdC+BJaj3dd4IG6mJe0paa1xqvtYCgQXWHJqutx289x4yj0TctAg3nlwHvZjDbUWdu2e2jmHMk1wFlROxs="
    },
    "frame": {
        "version": "1",
        "name": "Creator Vault",
        "iconUrl": "https://vaultcreator.xyz/logo.jpg",
        "homeUrl": "https://vaultcreator.xyz",
        "imageUrl": "https://vaultcreator.xyz/og.png",
        "buttonTitle": "Open App",
        "splashImageUrl": "https://vaultcreator.xyz/logo.jpg",
        "splashBackgroundColor": "#0a1628",
        "primaryCategory": "finance",
        "tags": [
            "defi",
            "staking",
            "creator",
            "base"
        ],
        "subtitle": "Stake. Earn. Unlock.",
        "description": "Creator Vault lets you stake creator tokens, earn APR rewards and unlock exclusive member benefits.",
        "heroImageUrl": "https://vaultcreator.xyz/og.png",
        "tagline": "Stake. Earn. Unlock.",
        "ogTitle": "Creator Vault",
        "ogDescription": "Stake creator tokens, earn APR rewards and unlock exclusive member benefits.",
        "ogImageUrl": "https://vaultcreator.xyz/og.png",
        "noindex": false
    }
});
}
