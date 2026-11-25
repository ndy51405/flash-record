import { create } from 'zustand';
import {
  createFavoriteLocation,
  deleteFavoriteLocation,
  listFavoriteLocations,
  updateFavoriteLocation,
  type CreateFavoriteLocationInput,
  type FavoriteLocation,
  type UpdateFavoriteLocationInput,
} from '../db/favoriteLocationRepository';

export interface FavoriteLocationStoreState {
  favorites: FavoriteLocation[];
  isLoading: boolean;
  isLoaded: boolean;

  loadFavorites: () => Promise<void>;
  addFavorite: (
    input: CreateFavoriteLocationInput,
  ) => Promise<FavoriteLocation>;
  editFavorite: (
    id: string,
    patch: UpdateFavoriteLocationInput,
  ) => Promise<FavoriteLocation | null>;
  removeFavorite: (id: string) => Promise<void>;
}

function sortFavorites(items: FavoriteLocation[]): FavoriteLocation[] {
  return [...items].sort((a, b) => {
    if (b.updatedAt !== a.updatedAt) {
      return b.updatedAt - a.updatedAt;
    }
    return b.createdAt - a.createdAt;
  });
}

export const useFavoriteLocationStore = create<FavoriteLocationStoreState>(
  (set) => ({
    favorites: [],
    isLoading: false,
    isLoaded: false,

    loadFavorites: async () => {
      set({ isLoading: true });
      try {
        const items = await listFavoriteLocations();
        set({ favorites: items, isLoading: false, isLoaded: true });
      } catch {
        set({ isLoading: false });
      }
    },

    addFavorite: async (input) => {
      const created = await createFavoriteLocation(input);
      set((state) => ({
        favorites: sortFavorites([created, ...state.favorites]),
        isLoaded: true,
      }));
      return created;
    },

    editFavorite: async (id, patch) => {
      const updated = await updateFavoriteLocation(id, patch);
      if (!updated) {
        return null;
      }
      set((state) => ({
        favorites: sortFavorites([
          updated,
          ...state.favorites.filter((item) => item.id !== id),
        ]),
      }));
      return updated;
    },

    removeFavorite: async (id) => {
      await deleteFavoriteLocation(id);
      set((state) => ({
        favorites: state.favorites.filter((item) => item.id !== id),
      }));
    },
  }),
);
