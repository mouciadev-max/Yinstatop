import MyApplicationsClient from "./MyApplicationsClient";

export const metadata = {
  title: "My Applications — Creator Dashboard — Yinstatop",
};

export default async function MyApplicationsPage() {
  return (
    <div className="px-6 py-8 lg:px-8">
      <MyApplicationsClient />
    </div>
  );
}
