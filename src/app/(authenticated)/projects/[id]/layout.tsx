'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ProjectProvider, createEmptyProjectData, type ProjectData } from '@/hooks/useProjectData';
import { ProjectHeader } from '@/components/ProjectHeader';
import { isMockMode } from '@/lib/supabase/client';

// モック用のローカルストレージキー
const MOCK_PROJECT_DATA_KEY = 'bassai_mock_project_data_';

export default function ProjectDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const projectId = params.id as string;

  const [projectData, setProjectData] = useState<ProjectData | null>(null);
  const [loading, setLoading] = useState(true);

  // プロジェクトデータの取得
  useEffect(() => {
    const fetchProjectData = async () => {
      if (isMockMode) {
        // モックモード: ローカルストレージから取得
        const stored = localStorage.getItem(MOCK_PROJECT_DATA_KEY + projectId);
        if (stored) {
          setProjectData(JSON.parse(stored));
        } else {
          // 新規プロジェクト
          const mockProjects = localStorage.getItem('bassai_mock_projects');
          const projects = mockProjects ? JSON.parse(mockProjects) : [];
          const project = projects.find((p: any) => p.id === projectId);
          const newData = createEmptyProjectData(projectId, project?.name || '新規案件');
          setProjectData(newData);
        }
        setLoading(false);
        return;
      }

      // TODO: Supabaseからデータを取得
      setProjectData(createEmptyProjectData(projectId, '案件'));
      setLoading(false);
    };

    fetchProjectData();
  }, [projectId]);

  if (loading || !projectData) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">読み込み中...</p>
      </div>
    );
  }

  return (
    <ProjectProvider initialData={projectData}>
      <div className="space-y-4">
        <ProjectHeader />
        <div className="bg-white rounded-lg border shadow-sm p-6">
          {children}
        </div>
      </div>
    </ProjectProvider>
  );
}
