import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { getShopImageSource } from "../lib/marketplace";

export type FavoriteItem = {
  id: string; // branch_id
  shopId?: string;
  name: string;
  location: string;
  rating: number;
  image: any;
};

type FavoritesContextType = {
  favorites: FavoriteItem[];
  loading: boolean;
  refreshFavorites: () => Promise<void>;
  addFavorite: (item: FavoriteItem) => Promise<void>;
  removeFavorite: (branchId: string) => Promise<void>;
  isFavorite: (branchId: string) => boolean;
};

const FavoritesContext = createContext<FavoritesContextType | null>(null);

export const FavoritesProvider = ({ children }: { children: React.ReactNode }) => {
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshFavorites = useCallback(async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id;
    if (!userId) {
      setFavorites([]);
      return;
    }

    setLoading(true);
    try {
      const { data: favRows, error } = await supabase
        .from("favorites")
        .select("branch_id, branches(id, shop_id, name, address, shops(id, name, logo_url, rating_avg, status))")
        .eq("user_id", userId);

      if (error) throw error;

      const loaded: FavoriteItem[] = [];
      (favRows ?? []).forEach((row: any, idx: number) => {
        const branch = Array.isArray(row.branches) ? row.branches[0] : row.branches;
        if (!branch) return;
        const shop = Array.isArray(branch.shops) ? branch.shops[0] : branch.shops;
        if (!shop || shop.status !== "approved") return;

        loaded.push({
          id: branch.id,
          shopId: shop.id,
          name: shop.name,
          location: branch.address || branch.name,
          rating: Number(shop.rating_avg ?? 0),
          image: getShopImageSource(shop.logo_url, idx),
        });
      });

      setFavorites(loaded);
    } catch (err) {
      console.warn("Could not load favorites:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshFavorites();
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      void refreshFavorites();
    });
    return () => {
      listener.subscription.unsubscribe();
    };
  }, [refreshFavorites]);

  const addFavorite = async (item: FavoriteItem) => {
    setFavorites((prev) => (prev.find((f) => f.id === item.id) ? prev : [...prev, item]));

    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id;
    if (!userId) return;

    const { error } = await supabase
      .from("favorites")
      .upsert({ user_id: userId, branch_id: item.id }, { onConflict: "user_id,branch_id" });

    if (error) {
      console.warn("Could not save favorite:", error.message);
      setFavorites((prev) => prev.filter((f) => f.id !== item.id));
    }
  };

  const removeFavorite = async (branchId: string) => {
    const prevSnapshot = favorites;
    setFavorites((prev) => prev.filter((item) => item.id !== branchId));

    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id;
    if (!userId) return;

    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("user_id", userId)
      .eq("branch_id", branchId);

    if (error) {
      console.warn("Could not remove favorite:", error.message);
      setFavorites(prevSnapshot);
    }
  };

  const isFavorite = (branchId: string) => {
    return favorites.some((item) => item.id === branchId);
  };

  return (
    <FavoritesContext.Provider
      value={{ favorites, loading, refreshFavorites, addFavorite, removeFavorite, isFavorite }}
    >
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used inside FavoritesProvider");
  return ctx;
};
