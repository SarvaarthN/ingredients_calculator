import { RecipeSkeleton } from "@/components/Skeletons";
import { getI18n } from "@/lib/i18n/server";

export default async function Loading() {
  const { t } = await getI18n();
  return <RecipeSkeleton label={t.loading.recipe} />;
}
