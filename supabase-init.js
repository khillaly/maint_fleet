// Supabase SDK loaded via global script tag above

        // ✅ SUPABASE INITIALIZATION
        // ⚠️ REPLACE THESE WITH YOUR ACTUAL SUPABASE URL AND ANON KEY
        const SUPABASE_URL = 'https://xomhiexarmnjjcpuqexc.supabase.co';
        const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhvbWhpZXhhcm1uampjcHVxZXhjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM1OTIwOTksImV4cCI6MjEwOTE2ODA5OX0.F_OiFn7RLajlpd6oMlddtAb6eAwirn3ZLHob6S-7xk8';

        const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

                // ---- helpers ----
        const clean = v => (v instanceof Date ? v.toISOString() : v);
        const cleanPayload = obj => {
            const out = {};
            Object.keys(obj || {}).forEach(k => {
                if (obj[k] === undefined) return;
                
                // 🔥 FIX: Convert empty strings to null for date/timestamp fields
                // to prevent PostgreSQL "invalid input syntax for type timestamp" errors.
                if (obj[k] === '' && (k.endsWith('At') || k.endsWith('Date') || k === 'timestamp')) {
                    out[k] = null;
                } else {
                    out[k] = clean(obj[k]);
                }
            });
            return out;
        };

        window.FB = {
            ready: true,
            supabase: supabase,

            collection: (db, table) => ({ _type: 'col', table }),
            doc: (db, table, id) => ({ _type: 'doc', table, id: String(id) }),
            where: (field, op, val) => ({ _type: 'where', field, op, val }),
            orderBy: (field, dir) => ({ _type: 'order', field, dir }),
            limit: (n) => ({ _type: 'limit', n }),
            query: (colRef, ...constraints) => ({ _type: 'query', colRef, constraints }),
            serverTimestamp: () => new Date().toISOString(),

            getDocs: async (q) => {
                const table = q._type === 'query' ? q.colRef.table : q.table;
                let qb = supabase.from(table).select('*');
                if (q._type === 'query') {
                    q.constraints.forEach(c => {
                        if (c._type === 'where') {
                            const v = clean(c.val);
                            if (c.op === '==') qb = qb.eq(c.field, v);
                            else if (c.op === '!=') qb = qb.neq(c.field, v);
                            else if (c.op === '>') qb = qb.gt(c.field, v);
                            else if (c.op === '>=') qb = qb.gte(c.field, v);
                            else if (c.op === '<') qb = qb.lt(c.field, v);
                            else if (c.op === '<=') qb = qb.lte(c.field, v);
                            else if (c.op === 'in') qb = qb.in(c.field, v);
                        }
                        if (c._type === 'order') qb = qb.order(c.field, { ascending: c.dir === 'asc' });
                        if (c._type === 'limit') qb = qb.limit(c.n);
                    });
                }
                const { data, error } = await qb;
                if (error) throw error;
                const docs = (data || []).map(d => ({
                    id: d.id,
                    ref: { _type: 'doc', table, id: d.id },
                    data: () => d,
                    exists: () => true
                }));
                return {
                    docs,
                    forEach: function (cb) { docs.forEach(d => cb(d)); },
                    empty: docs.length === 0,
                    size: docs.length
                };
            },

            getDoc: async (d) => {
                const { data, error } = await supabase.from(d.table).select('*').eq('id', d.id).maybeSingle();
                if (error) throw error;
                return { exists: () => !!data, data: () => data || {}, id: d.id };
            },

            addDoc: async (col, data) => {
                const payload = cleanPayload(data);
                if (!payload.id) payload.id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2));
                const { error } = await supabase.from(col.table).insert([payload]);
                if (error) throw error;
                return { id: payload.id };
            },

            // THE FIX: merge = UPDATE first, INSERT only if the row doesn't exist
            setDoc: async (d, data, opts) => {
                const payload = cleanPayload(data);
                delete payload.id;
                if (opts && opts.merge) {
                    const { data: upd, error: e1 } = await supabase
                        .from(d.table).update(payload).eq('id', d.id).select('id');
                    if (e1) throw e1;
                    if (upd && upd.length) return true;
                    
                    // 🛡️ Only refuse to re-create a user document when the caller
                    //     explicitly asks to protect a self-update (opts.protectSelf).
                    //     Admin/Manager flows that ADD a new user fall through to upsert().
                    if (d.table === 'users' && opts.protectSelf === true) {
                        throw new Error('Your user account is no longer registered. Please contact the Manager.');
                    }
                }
                const { error } = await supabase.from(d.table).upsert({ ...payload, id: d.id });
                if (error) throw error;
                return true;
            },

            updateDoc: async (d, data) => {
                const payload = cleanPayload(data);
                delete payload.id;
                const { error } = await supabase.from(d.table).update(payload).eq('id', d.id);
                if (error) throw error;
                return true;
            },

            deleteDoc: async (d) => {
                const { error } = await supabase.from(d.table).delete().eq('id', d.id);
                if (error) throw error;
                return true;
            }
        };

        // Dispatch the ready event so the app knows the database is connected
        window.dispatchEvent(new Event('firebase-ready'));
        console.log("✅ Supabase initialized & Adapter ready");

// ==========================================
// PUSH NOTIFICATIONS (Supabase Poller handles this)
// ==========================================
window.setupPushNotifications = async function(userName) {
    console.log("Push notifications handled by Supabase Realtime/Poller.");
};
