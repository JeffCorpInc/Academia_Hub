import { useState, useRef, useCallback } from "react";
import { useLectures } from "@/hooks/use-lectures";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Upload,
  FileText,
  File,
  FileType,
  Trash2,
  Download,
  Eye,
  BookOpen,
  CloudUpload,
} from "lucide-react";
import type { Lecture } from "@shared/schema";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(date: string | Date | null): string {
  if (!date) return "";
  return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function getFileIcon(mimeType: string) {
  if (mimeType === "application/pdf")
    return { icon: FileType, color: "text-red-500", bg: "bg-red-50 dark:bg-red-950/30", label: "PDF" };
  if (mimeType.includes("word") || mimeType.includes("document"))
    return { icon: FileText, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950/30", label: "Word" };
  if (mimeType.includes("powerpoint") || mimeType.includes("presentation"))
    return { icon: File, color: "text-orange-500", bg: "bg-orange-50 dark:bg-orange-950/30", label: "PPT" };
  if (mimeType.includes("excel") || mimeType.includes("spreadsheet"))
    return { icon: File, color: "text-green-500", bg: "bg-green-50 dark:bg-green-950/30", label: "Excel" };
  return { icon: File, color: "text-muted-foreground", bg: "bg-muted/40", label: "File" };
}

async function fetchFileBlob(lectureId: number): Promise<{ blob: Blob; filename: string } | null> {
  const res = await fetch(`/api/lectures/${lectureId}/file`, { credentials: "include" });
  if (!res.ok) return null;
  const disposition = res.headers.get("content-disposition") || "";
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : "file";
  const blob = await res.blob();
  return { blob, filename };
}

function LectureCard({ lecture, onDelete }: { lecture: Lecture; onDelete: (id: number) => void }) {
  const fileInfo = getFileIcon(lecture.mimeType);
  const FileIcon = fileInfo.icon;
  const isPdf = lecture.mimeType === "application/pdf";
  const [loading, setLoading] = useState(false);

  const handleView = async () => {
    setLoading(true);
    const result = await fetchFileBlob(lecture.id);
    setLoading(false);
    if (!result) return;
    const url = URL.createObjectURL(result.blob);
    window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  const handleDownload = async () => {
    setLoading(true);
    const result = await fetchFileBlob(lecture.id);
    setLoading(false);
    if (!result) return;
    const url = URL.createObjectURL(result.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = lecture.originalName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  return (
    <Card className="flex flex-row items-center gap-4 p-4 group hover:border-primary/40 transition-all">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${fileInfo.bg}`}>
        <FileIcon className={`w-6 h-6 ${fileInfo.color}`} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <h3 className="font-semibold truncate max-w-xs">{lecture.title}</h3>
          <Badge variant="secondary" className="text-[10px] shrink-0">{fileInfo.label}</Badge>
        </div>
        <p className="text-xs text-muted-foreground truncate">{lecture.originalName}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {formatBytes(lecture.size)} · {formatDate(lecture.uploadedAt)}
        </p>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {isPdf ? (
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-primary"
            title="View in browser"
            onClick={handleView}
            disabled={loading}
            data-testid={`button-view-${lecture.id}`}
          >
            <Eye className="w-4 h-4" />
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-primary"
          title="Download"
          onClick={handleDownload}
          disabled={loading}
          data-testid={`button-download-${lecture.id}`}
        >
          <Download className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
          title="Delete"
          onClick={() => onDelete(lecture.id)}
          data-testid={`button-delete-${lecture.id}`}
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  );
}

function UploadDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { uploadLecture } = useLectures();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const ACCEPTED = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip";

  const handleFile = (f: File) => {
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^/.]+$/, ""));
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [title]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    uploadLecture.mutate({ file, title: title || file.name }, {
      onSuccess: () => {
        setFile(null);
        setTitle("");
        onOpenChange(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Upload Lecture File</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
              dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/30"
            }`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPTED}
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />
            {file ? (
              <div className="flex flex-col items-center gap-2">
                <div className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center">
                  <FileText className="w-7 h-7 text-primary" />
                </div>
                <p className="font-medium text-sm">{file.name}</p>
                <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-xs text-muted-foreground"
                  onClick={(e) => { e.stopPropagation(); setFile(null); setTitle(""); }}
                >
                  Change file
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="w-14 h-14 bg-muted rounded-xl flex items-center justify-center">
                  <CloudUpload className="w-7 h-7 text-muted-foreground" />
                </div>
                <div>
                  <p className="font-medium text-sm">Drag & drop or click to upload</p>
                  <p className="text-xs text-muted-foreground mt-1">PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT, ZIP · Max 100MB</p>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label>Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Week 3 – Introduction to Algorithms"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!file || uploadLecture.isPending} className="gap-2">
              <Upload className="w-4 h-4" />
              {uploadLecture.isPending ? "Uploading..." : "Upload"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function LecturesPage() {
  const { lectures, isLoading, deleteLecture } = useLectures();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = lectures?.filter(l =>
    l.title.toLowerCase().includes(search.toLowerCase()) ||
    l.originalName.toLowerCase().includes(search.toLowerCase())
  ) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold">Lectures</h1>
          <p className="text-muted-foreground">Your uploaded PDFs, presentations, and documents.</p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)} className="gap-2 shadow-lg shadow-primary/25">
          <Upload className="w-4 h-4" /> Upload Lecture
        </Button>
      </div>

      <div className="relative">
        <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search lectures..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
        </div>
      ) : filtered.length > 0 ? (
        <div className="space-y-3">
          {filtered.map(lecture => (
            <LectureCard
              key={lecture.id}
              lecture={lecture}
              onDelete={(id) => deleteLecture.mutate(id)}
            />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center border-2 border-dashed border-border rounded-xl">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-8 h-8 text-muted-foreground opacity-40" />
          </div>
          <h3 className="text-lg font-medium mb-1">No lectures yet</h3>
          <p className="text-muted-foreground mb-4 text-sm">
            {search ? "No files match your search." : "Upload your first lecture file to get started."}
          </p>
          {!search && (
            <Button variant="outline" onClick={() => setIsDialogOpen(true)} className="gap-2">
              <Upload className="w-4 h-4" /> Upload First Lecture
            </Button>
          )}
        </div>
      )}

      <UploadDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </div>
  );
}
