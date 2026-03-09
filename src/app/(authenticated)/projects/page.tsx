'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase, isMockMode } from '@/lib/supabase/client';

interface Project {
  id: string;
  name: string;
  siteName: string;
  estimateDate: string;
  status: 'draft' | 'submitted' | 'approved';
  totalAmount: number;
}

// モック用のローカルストレージキー
const MOCK_PROJECTS_KEY = 'bassai_mock_projects';

// モックデータの初期値
const initialMockProjects: Project[] = [
  {
    id: '1',
    name: '渋谷区公園伐採工事',
    siteName: '渋谷区立中央公園',
    estimateDate: '2024-03-15',
    status: 'draft',
    totalAmount: 1250000,
  },
  {
    id: '2',
    name: '新宿ビル外構整備',
    siteName: '新宿区西新宿3丁目',
    estimateDate: '2024-03-10',
    status: 'submitted',
    totalAmount: 890000,
  },
];

export default function ProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');

  // プロジェクト一覧の取得
  useEffect(() => {
    const fetchProjects = async () => {
      if (isMockMode) {
        // モックモード: ローカルストレージから取得
        const stored = localStorage.getItem(MOCK_PROJECTS_KEY);
        if (stored) {
          setProjects(JSON.parse(stored));
        } else {
          setProjects(initialMockProjects);
          localStorage.setItem(MOCK_PROJECTS_KEY, JSON.stringify(initialMockProjects));
        }
        setLoading(false);
        return;
      }

      // Supabaseから取得
      if (!supabase) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('projects')
        .select(`
          id,
          name,
          status,
          created_at,
          project_site_info (
            site_name,
            estimate_date
          )
        `)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching projects:', error);
        setLoading(false);
        return;
      }

      const projectList: Project[] = (data || []).map((p: any) => ({
        id: p.id,
        name: p.name,
        siteName: p.project_site_info?.site_name || '',
        estimateDate: p.project_site_info?.estimate_date || '',
        status: p.status,
        totalAmount: 0, // 別途計算が必要
      }));

      setProjects(projectList);
      setLoading(false);
    };

    fetchProjects();
  }, []);

  // 新規プロジェクト作成
  const handleCreateProject = async () => {
    if (!newProjectName.trim()) return;

    if (isMockMode) {
      // モックモード: ローカルで追加
      const newProject: Project = {
        id: Date.now().toString(),
        name: newProjectName,
        siteName: '',
        estimateDate: new Date().toISOString().split('T')[0],
        status: 'draft',
        totalAmount: 0,
      };

      const updatedProjects = [newProject, ...projects];
      setProjects(updatedProjects);
      localStorage.setItem(MOCK_PROJECTS_KEY, JSON.stringify(updatedProjects));

      setDialogOpen(false);
      setNewProjectName('');
      router.push(`/projects/${newProject.id}`);
      return;
    }

    // Supabaseに保存
    if (!supabase) return;

    const { data, error } = await supabase
      .from('projects')
      .insert({ name: newProjectName })
      .select()
      .single();

    if (error) {
      console.error('Error creating project:', error);
      return;
    }

    setDialogOpen(false);
    setNewProjectName('');
    router.push(`/projects/${data.id}`);
  };

  // ステータスバッジの色
  const getStatusBadge = (status: Project['status']) => {
    switch (status) {
      case 'draft':
        return <Badge variant="secondary">下書き</Badge>;
      case 'submitted':
        return <Badge className="bg-blue-500 hover:bg-blue-600">提出済</Badge>;
      case 'approved':
        return <Badge className="bg-green-500 hover:bg-green-600">承認済</Badge>;
    }
  };

  // 金額フォーマット
  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('ja-JP', {
      style: 'currency',
      currency: 'JPY',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">読み込み中...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ヘッダー */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">案件一覧</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-green-700 hover:bg-green-800">
              新規作成
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>新規案件作成</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="projectName">案件名</Label>
                <Input
                  id="projectName"
                  placeholder="例：〇〇公園伐採工事"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateProject();
                  }}
                />
              </div>
              <Button
                onClick={handleCreateProject}
                className="w-full bg-green-700 hover:bg-green-800"
                disabled={!newProjectName.trim()}
              >
                作成
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* テーブル */}
      {projects.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border">
          <p className="text-gray-500">案件がありません</p>
          <p className="text-sm text-gray-400 mt-1">
            「新規作成」から案件を追加してください
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>案件名</TableHead>
                <TableHead>現場名</TableHead>
                <TableHead>見積日</TableHead>
                <TableHead>ステータス</TableHead>
                <TableHead className="text-right">合計金額</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => (
                <TableRow
                  key={project.id}
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() => router.push(`/projects/${project.id}`)}
                >
                  <TableCell className="font-medium">{project.name}</TableCell>
                  <TableCell>{project.siteName || '-'}</TableCell>
                  <TableCell>{project.estimateDate || '-'}</TableCell>
                  <TableCell>{getStatusBadge(project.status)}</TableCell>
                  <TableCell className="text-right">
                    {project.totalAmount > 0 ? formatAmount(project.totalAmount) : '-'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
