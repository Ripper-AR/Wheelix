import { ReactNode, useCallback, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  ScrollViewProps,
} from "react-native";

type Props = ScrollViewProps & {
  children: ReactNode;
  refreshColor?: string;
  refreshBackgroundColor?: string;
  onRefreshComplete?: () => void;
};

export default function RefreshableScrollView({
  children,
  refreshControl,
  refreshColor = "#A33622",
  refreshBackgroundColor = "#20202B",
  onRefreshComplete,
  ...scrollProps
}: Props) {
  const [refreshing, setRefreshing] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      setRefreshVersion((version) => version + 1);
      onRefreshComplete?.();
    }, 650);
  }, [onRefreshComplete]);

  return (
    <ScrollView
      key={refreshVersion}
      {...scrollProps}
      alwaysBounceVertical={scrollProps.alwaysBounceVertical ?? true}
      bounces={scrollProps.bounces ?? true}
      overScrollMode={scrollProps.overScrollMode ?? "always"}
      refreshControl={
        refreshControl ?? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={refreshColor}
            colors={[refreshColor]}
            progressBackgroundColor={refreshBackgroundColor}
          />
        )
      }
    >
      {children}
    </ScrollView>
  );
}
