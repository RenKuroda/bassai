'use client';

import { useRouter, useParams, usePathname } from 'next/navigation';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { useProjectData } from '@/hooks/useProjectData';
import { isMockMode } from '@/lib/supabase/client';

const MOCK_PROJECT_DATA_KEY = 'bassai_mock_project_data_';

const tabs = [
  { value: 'site-info', label: '基本情報', path: '' },
  { value: 'irregular', label: 'イレギュラー', path: '/irregular' },
  { value: 'materials', label: '発生材', path: '/materials' },
  { value: 'dump', label: 'ダンプ', path: '/dump' },
  { value: 'cost', label: '原価', path: '/cost' },
  { value: 'summary', label: 'サマリー', path: '/summary' },
];

export function ProjectHeader() {
  const router = useRouter();
  const params = useParams();
  const pathname = usePathname();
  const projectId = params.id as string;

  // Provider内の最新データを取得
  const { projectData } = useProjectData();

  // 現在のタブを判定
  const currentTab = tabs.find(tab => {
    const basePath = `/projects/${projectId}`;
    if (tab.path === '') {
      return pathname === basePath || pathname === basePath + '/';
    }
    return pathname === basePath + tab.path;
  })?.value || 'site-info';

  // タブ切り替え
  const handleTabChange = (value: string) => {
    const tab = tabs.find(t => t.value === value);
    if (tab) {
      router.push(`/projects/${projectId}${tab.path}`);
    }
  };

  // 保存処理 - 最新のprojectDataを保存
  const handleSave = () => {
    if (isMockMode) {
      localStorage.setItem(
        MOCK_PROJECT_DATA_KEY + projectId,
        JSON.stringify(projectData)
      );
      alert('保存しました');
    }
    // TODO: Supabase保存
  };

  return (
    <>
      <div className="flex justify-between items-center">
        <div>
          <button
            onClick={() => router.push('/projects')}
            className="text-sm text-gray-500 hover:text-gray-700 mb-1"
          >
            ← 案件一覧に戻る
          </button>
          <h2 className="text-xl font-bold text-gray-800">{projectData.name}</h2>
        </div>
        <Button
          onClick={handleSave}
          className="bg-green-700 hover:bg-green-800"
        >
          保存
        </Button>
      </div>

      <Tabs value={currentTab} onValueChange={handleTabChange}>
        <TabsList className="grid w-full grid-cols-6 bg-gray-100">
          {tabs.map(tab => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </>
  );
}
