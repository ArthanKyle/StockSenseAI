import { useEffect, useState } from "react";
import { navigationConfig } from "../config/navigation";
import type { Role, NavigationItem } from "../config/navigation";

interface User {
  role: Role;
}

interface UseNavigationVisibilityParams {
  user: User | null;
}

interface UseNavigationVisibilityReturn {
  visibleItems: NavigationItem[];
  isItemVisible: (path: string) => boolean;
}

export function useNavigationVisibility({
  user,
}: UseNavigationVisibilityParams): UseNavigationVisibilityReturn {
  const [visibleItems, setVisibleItems] = useState<NavigationItem[]>([]);

  useEffect(() => {
    if (!user) {
      setVisibleItems([]);
      return;
    }

    const filteredItems = navigationConfig.filter((item: NavigationItem) =>
      item.allowedRoles.includes(user.role)
    );

    setVisibleItems(filteredItems);
  }, [user]);

  const isItemVisible = (path: string): boolean => {
    if (!user) return false;
    const item = navigationConfig.find((i: NavigationItem) => i.path === path);
    return item ? item.allowedRoles.includes(user.role) : false;
  };

  return { visibleItems, isItemVisible };
}

export default useNavigationVisibility;

