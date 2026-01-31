import { useState, useEffect } from 'react';
import { getUserData } from '../../../utils/auth';

export const useUserData = () => {
  const [businessName, setBusinessName] = useState("");
  const [businessEmail, setBusinessEmail] = useState("");
  const [userId, setUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const u = await getUserData();
        if (u) {
          setBusinessName(u.businessName || u.username || "");
          setBusinessEmail(u.email || "");
          if (u.id) {
            setUserId(Number(u.id));
          }
        }
      } catch (e) {
        console.error('Error loading user data:', e);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  return { businessName, businessEmail, userId, loading };
};

