import { ListSkeleton } from "@/components/Skeletons";
import { getI18n } from "@/lib/i18n/server";

export default async function Loading() {
  const { t } = await getI18n();
  return <ListSkeleton label={t.loading.recipes} />;
}
