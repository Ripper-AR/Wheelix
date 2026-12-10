import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Alert } from "react-native";
import { supabase } from "../lib/supabase";

export type FavoriteItem = {
  id: string;
  name: string;
  location: string;
  rating: number;
  image: number;
  imageUrl?: string | null;
  branchId?: string;
  serviceId?: string;
};

type FavoritesContextType = {
  favorites: FavoriteItem[];
  addFavorite: (item: FavoriteItem) => Promise<void>;
  removeFavorite: (id: string) => Promise<void>;
  isFavorite: (id: string) => boolean;
};

const FavoritesContext = createContext<FavoritesContextType | null>(null);

function showError(error: unknown) {
  Alert.alert(
    "Favorites unavailable",
    error instanceof Error ? error.message : "Please try again.",
  );
}

export const FavoritesProvider = ({ children }: { children: React.ReactNode }) => {
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);

  const loadFavorites = useCallback(async (userId: string) => {
    const { data: rows, error } = await supabase
      .from("favorites")
      .select("shop_id")
      .eq("user_id", userId)
      .not("shop_id", "is", null);
    if (error) throw error;

    const shopIds = [...new Set((rows ?? []).flatMap((row) => row.shop_id ? [row.shop_id] : []))];
    if (shopIds.length === 0) {
      setFavorites([]);
      return;
    }

    const [shopsResult, branchesResult, servicesResult] = await Promise.all([
      supabase
        .from("shops")
        .select("id,business_name,logo_url")
        .in("id", shopIds),
      supabase
        .from("shop_branches")
        .select("id,shop_id,address")
        .in("shop_id", shopIds)
        .eq("is_active", true),
      supabase
        .from("services")
        .select("id,shop_id,branch_id")
        .in("shop_id", shopIds)
        .eq("is_active", true),
    ]);
    if (shopsResult.error) throw shopsResult.error;
    if (branchesResult.error) throw branchesResult.error;
    if (servicesResult.error) throw servicesResult.error;

    const branchByShop = new Map<string, { id: string; address: string }>();
    for (const branch of branchesResult.data ?? []) {
      if (!branchByShop.has(branch.shop_id)) {
        branchByShop.set(branch.shop_id, { id: branch.id, address: branch.address });
      }
    }
    setFavorites((shopsResult.data ?? []).flatMap((shop) => {
      const branch = branchByShop.get(shop.id);
      const service = (servicesResult.data ?? []).find((item) =>
        item.shop_id === shop.id && (!item.branch_id || item.branch_id === branch?.id),
      );
      if (!branch || !service) return [];
      return [{
        id: shop.id,
        name: shop.business_name,
        location: branch.address,
        rating: 0,
        image: require("../assets/home/1.jpg"),
        imageUrl: shop.logo_url,
        branchId: branch.id,
        serviceId: service.id,
      }];
    }));
  }, []);

  useEffect(() => {
    let active = true;
    const sync = async (userId: string | null) => {
      if (!userId) {
        if (active) setFavorites([]);
        return;
      }
      try {
        await loadFavorites(userId);
      } catch (error) {
        if (active) showError(error);
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void sync(session?.user.id ?? null);
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error;
      return sync(data.session?.user.id ?? null);
    }).catch(showError);

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadFavorites]);

  const addFavorite = useCallback(async (item: FavoriteItem) => {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error("Sign in to save favorites.");

    const previous = favorites;
    setFavorites((current) => current.some((favorite) => favorite.id === item.id)
      ? current
      : [...current, item]);
    const { error } = await supabase
      .from("favorites")
      .insert({ user_id: user.id, shop_id: item.id });
    if (error && error.code !== "23505") {
      setFavorites(previous);
      showError(error);
    }
  }, [favorites]);

  const removeFavorite = useCallback(async (id: string) => {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error("Sign in to manage favorites.");

    const previous = favorites;
    setFavorites((current) => current.filter((item) => item.id !== id));
    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("user_id", user.id)
      .eq("shop_id", id);
    if (error) {
      setFavorites(previous);
      showError(error);
    }
  }, [favorites]);

  const isFavorite = useCallback(
    (id: string) => favorites.some((item) => item.id === id),
    [favorites],
  );

  return (
    <FavoritesContext.Provider value={{ favorites, addFavorite, removeFavorite, isFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used inside FavoritesProvider");
  return ctx;
};
