const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createClient } = require('@supabase/supabase-js');

function loadSeedListings() {
    let source = fs.readFileSync(path.join(__dirname, '..', 'data', 'listings.js'), 'utf8');

    const replacements = [
        ['export const NO_CAPACITY =', 'const NO_CAPACITY ='],
        ['export default listings.map', 'const DEFAULT_EXPORT = listings.map'],
        ['export { COORDINATED_ACCESS_PHONE, LAST_CHECKED };', ''],
    ];

    for (const [from, to] of replacements) {
        if (!source.includes(from)) {
            throw new Error(`Could not find expected listing source marker: ${from}`);
        }
        source = source.replace(from, to);
    }

    if (/^export\s/m.test(source)) {
        throw new Error('The listing source has an unsupported export; update the seed loader.');
    }

    const module = { exports: {} };
    vm.runInNewContext(`${source}\nmodule.exports = DEFAULT_EXPORT;`, { module }, {
        filename: 'data/listings.js',
    });

    return JSON.parse(JSON.stringify(module.exports));
}

function toDatabaseRow(listing) {
    return {
        id: listing.id,
        name: listing.name,
        category: listing.category,
        offers: listing.offers ?? [],
        address: listing.address,
        phones: listing.phones ?? [],
        hours: listing.hours,
        serves: listing.serves,
        couples: listing.couples,
        pets: listing.pets,
        requirements: listing.requirements ?? [],
        access: listing.access,
        access_note: listing.accessNote,
        source: listing.source,
        hide_address: listing.hideAddress ?? false,
        helpline_only: listing.helplineOnly ?? false,
        last_checked: listing.lastChecked,
        claim_status: listing.claimStatus,
        capacity: listing.capacity,
        closure: listing.closure,
    };
}

async function seedListings() {
    const url = process.env.SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL;
    const secretKey = process.env.SUPABASE_SECRET_KEY
        || process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !secretKey) {
        throw new Error(
            'Set SUPABASE_URL and SUPABASE_SECRET_KEY in the root .env file before seeding.',
        );
    }

    const supabase = createClient(url, secretKey, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
    const rows = loadSeedListings().map(toDatabaseRow);
    const { error } = await supabase
        .from('listings')
        .upsert(rows, { onConflict: 'id', ignoreDuplicates: true });

    if (error) throw error;
    console.log(`Submitted ${rows.length} built-in listings; existing IDs were left unchanged.`);
}

seedListings().catch(error => {
    console.error('Failed to seed Supabase listings:', error.message);
    process.exitCode = 1;
});
