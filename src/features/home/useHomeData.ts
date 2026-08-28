import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useDatabase } from '../../db/client';
import { getHomeDashboard, type HomeDashboardData } from '../../db/queries/dashboard';

/** Loads the dashboard aggregate whenever the Home tab regains focus. */
export function useHomeData(): { data: HomeDashboardData | null; loading: boolean; reload: () => void } {
  const db = useDatabase();
  const [data, setData] = useState<HomeDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const result = await getHomeDashboard(db);
      setData(result);
    } catch (error) {
      // keep previous data; screens render empty states
    } finally {
      setLoading(false);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return { data, loading, reload: load };
}
