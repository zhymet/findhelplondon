export function mapSupabaseListing(row) {
    if (
        !row
        || typeof row.id !== 'string'
        || typeof row.name !== 'string'
        || !['shelter', 'service'].includes(row.category)
    ) {
        throw new Error('Supabase returned a listing with an invalid id, name, or category.');
    }

    return {
        id: row.id,
        name: row.name,
        category: row.category,
        offers: row.offers ?? [],
        address: row.address ?? null,
        phones: row.phones ?? [],
        hours: row.hours ?? '',
        serves: row.serves ?? undefined,
        couples: row.couples ?? undefined,
        pets: row.pets ?? undefined,
        requirements: row.requirements ?? [],
        access: row.access ?? undefined,
        accessNote: row.access_note ?? undefined,
        source: row.source ?? undefined,
        hideAddress: row.hide_address ?? false,
        helplineOnly: row.helpline_only ?? false,
        lastChecked: row.last_checked ?? '',
        claimStatus: row.claim_status ?? 'unclaimed',
        capacity: row.capacity ?? {
            mode: 'none',
            updatedAt: null,
            strained: false,
            staleAfterHours: 8,
            byType: null,
        },
        closure: row.closure ?? null,
    };
}

export function mapSupabaseListings(rows) {
    if (!Array.isArray(rows)) {
        throw new Error('Supabase returned an invalid listings response.');
    }
    return rows.map(mapSupabaseListing);
}
