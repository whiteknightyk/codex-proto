import { TaskEditorPage } from "@/src/components/TaskEditorPage";

type EditTaskRouteProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function EditTaskRoute({ params }: EditTaskRouteProps) {
  const { id } = await params;

  return <TaskEditorPage taskId={id} />;
}
