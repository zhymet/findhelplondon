// Suggestions of places or services the app doesn't know about yet.
// Anyone can send one; approved admins review them (supabase/suggestions.sql).

import { supabase } from './supabase.js';
import { mapSupabaseListing } from './listings.js';

function db() {
    if (!supabase) throw new Error('Suggestions need Supabase. Add your keys to .env and restart Expo.');
    return supabase;
}

export async function submitSuggestion(form) {
    const { error } = await db().from('suggestions').insert({
        name: form.name.trim(),
        kinds: form.kinds || [],
        address: (form.address || '').trim(),
        phone: (form.phone || '').trim(),
        website: (form.website || '').trim(),
        hours: (form.hours || '').trim(),
        who_for: (form.whoFor || '').trim(),
        note: (form.note || '').trim(),
        from_organization: !!form.fromOrganization,
        contact: (form.contact || '').trim(),
    });
    if (error) throw error;
}

export function mapSuggestion(row) {
    return {
        id: row.id,
        name: row.name,
        kinds: row.kinds || [],
        address: row.address || '',
        phone: row.phone || '',
        website: row.website || '',
        hours: row.hours || '',
        whoFor: row.who_for || '',
        note: row.note || '',
        fromOrganization: row.from_organization,
        contact: row.contact || '',
        status: row.status,
        listingId: row.listing_id ?? null,
        closedBy: row.closed_by ?? null,
        at: Date.parse(row.created_at),
    };
}

export async function loadSuggestions() {
    const { data, error } = await db().from('suggestions').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data.map(mapSuggestion);
}

export async function dismissSuggestion(id, adminName) {
    const { data, error } = await db().from('suggestions')
        .update({ status: 'dismissed', closed_by: adminName })
        .eq('id', id).select('*').single();
    if (error) throw error;
    return mapSuggestion(data);
}

// "Men's Mission (Mission Services)" -> "mens-mission-mission-services"
export const listingIdFromName = name => (name || '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');

// Creates the listing (as "call first", unclaimed) and marks the suggestion added.
export async function addListingFromSuggestion(suggestionId, listing) {
    const { data, error } = await db().rpc('add_listing_from_suggestion', {
        suggestion: suggestionId,
        new_id: listing.id,
        new_category: listing.category,
        new_name: listing.name.trim(),
        new_offers: listing.offers,
        new_address: listing.address || '',
        new_phone: listing.phone || '',
        new_hours: listing.hours || '',
    });
    if (error) throw error;
    return mapSupabaseListing(data);
}
