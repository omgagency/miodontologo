import { ProfileView, profileMetadata } from "@/components/ProfileView";

export async function generateMetadata({ params }: PageProps<"/clinica/[slug]">) {
  return profileMetadata((await params).slug);
}

export default async function Page({ params }: PageProps<"/clinica/[slug]">) {
  return <ProfileView slug={(await params).slug} expectedType="clinic" />;
}
