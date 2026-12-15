import { ProfileView, profileMetadata } from "@/components/ProfileView";

export async function generateMetadata({ params }: PageProps<"/dr/[slug]">) {
  return profileMetadata((await params).slug);
}

export default async function Page({ params }: PageProps<"/dr/[slug]">) {
  return <ProfileView slug={(await params).slug} expectedType="dentist" />;
}
