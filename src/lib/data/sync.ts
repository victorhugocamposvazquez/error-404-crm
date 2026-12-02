// Sincronización por diferencias entre el estado de la app y Supabase.
//
// CrmContext sigue mutando su estado local como siempre (optimista). Este motor
// compara el estado con lo último que sabe que está en el servidor y escribe solo
// lo que cambió. Así cualquier acción nueva del contexto queda persistida sin
// tener que escribir su llamada a Supabase a mano.

import {
  CollectionKey,
  Collections,
  Item,
  Row,
  TABLE,
  WRITE_ORDER,
  toRow,
} from "./rows";

type WriteResult = PromiseLike<{ error: { message: string } | null }>;

/** Lo mínimo que se usa del cliente de Supabase (facilita probarlo con un doble). */
export interface SyncClient {
  from(table: string): {
    insert(rows: Row[]): WriteResult;
    upsert(rows: Row[]): WriteResult;
    update(row: Row): { eq(column: string, value: string): WriteResult };
    delete(): { in(column: string, values: string[]): WriteResult };
  };
}

export interface Sync {
  /** Marca como ya guardado lo que se acaba de cargar del servidor. */
  seed(data: Collections): void;
  /** Escribe en el servidor las diferencias con lo último sincronizado. */
  flush(data: Collections): Promise<void>;
  /**
   * Decide si un cambio que llega en vivo debe aplicarse al estado local.
   * false = es el eco de algo que escribimos nosotros, o hay una edición local
   * sin guardar de ese mismo registro (gana la local, que se escribirá enseguida).
   */
  acceptRemote<K extends CollectionKey>(key: K, incoming: Item<K>, local?: Item<K>): boolean;
  /** Igual, para un borrado remoto. */
  acceptRemoteDelete(key: CollectionKey, id: string): boolean;
}

export function createSync(client: SyncClient, workspaceId: string): Sync {
  const synced = {} as Record<CollectionKey, Map<string, string>>;
  for (const key of WRITE_ORDER) synced[key] = new Map();

  const canon = <K extends CollectionKey>(key: K, item: Item<K>): string =>
    JSON.stringify(toRow(key, item, workspaceId));

  const check = async (op: WriteResult, what: string) => {
    const { error } = await op;
    if (error) throw new Error(`${what}: ${error.message}`);
  };

  return {
    seed(data) {
      for (const key of WRITE_ORDER) {
        synced[key] = new Map(
          (data[key] as Item<typeof key>[]).map((item) => [item.id, canon(key, item)])
        );
      }
    },

    async flush(data) {
      for (const key of WRITE_ORDER) {
        const inserts: [string, string][] = [];
        const updates: [string, string][] = [];
        for (const item of data[key] as Item<typeof key>[]) {
          const next = canon(key, item);
          const known = synced[key].get(item.id);
          if (known === next) continue;
          (known === undefined ? inserts : updates).push([item.id, next]);
        }
        if (inserts.length) {
          await check(
            client.from(TABLE[key]).insert(inserts.map(([, json]) => JSON.parse(json) as Row)),
            `insert ${TABLE[key]}`
          );
          for (const [id, json] of inserts) synced[key].set(id, json);
        }
        if (updates.length && key === "messages") {
          // En un mensaje ajeno se puede reaccionar o fijarlo, pero no volver a insertarlo
          // (un upsert pasa por el permiso de alta, que exige ser su autor): va con UPDATE.
          for (const [id, json] of updates) {
            const { id: _id, ...patch } = JSON.parse(json) as Row;
            await check(client.from(TABLE[key]).update(patch).eq("id", id), `update ${TABLE[key]}`);
            synced[key].set(id, json);
          }
        } else if (updates.length) {
          await check(
            client.from(TABLE[key]).upsert(updates.map(([, json]) => JSON.parse(json) as Row)),
            `update ${TABLE[key]}`
          );
          for (const [id, json] of updates) synced[key].set(id, json);
        }
      }

      // Borrados: solo de registros que sabemos que existen en el servidor.
      for (const key of [...WRITE_ORDER].reverse()) {
        const alive = new Set(data[key].map((item) => item.id));
        const gone = [...synced[key].keys()].filter((id) => !alive.has(id));
        if (!gone.length) continue;
        await check(client.from(TABLE[key]).delete().in("id", gone), `delete ${TABLE[key]}`);
        for (const id of gone) synced[key].delete(id);
      }
    },

    acceptRemote(key, incoming, local) {
      const next = canon(key, incoming);
      const known = synced[key].get(incoming.id);
      if (known === next) return false;
      if (local && known !== undefined && canon(key, local) !== known) return false;
      synced[key].set(incoming.id, next);
      return true;
    },

    acceptRemoteDelete(key, id) {
      return synced[key].delete(id);
    },
  };
}
