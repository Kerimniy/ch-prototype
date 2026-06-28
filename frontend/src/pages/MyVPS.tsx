import { useState, useEffect } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Server,
  Cpu,
  HardDrive,
  Play,
  Square,
  Trash2,
  Loader2,
  Globe,
  Layers,
  Calendar
} from "lucide-react";

interface Vps {
  id: string; 
  vcpu: number;
  ram: number;
  storage: number;
  ip: string;
  os: string;
  status: string;
  createdAt: string;
}

export default function MyServersPage() {
  const [servers, setServers] = useState<Vps[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [processingIds, setProcessingIds] = useState<Record<string, boolean>>({});

  const fetchServers = async () => {
    try {
      const res = await fetch("/api/vps/get");
      if (res.status === 204) {
        setServers([]);
        return;
      }
      if (!res.ok) throw new Error("Не удалось загрузить список серверов");
      const data = await res.json();
      setServers(data || []);
    } catch (err) {
      setError("Ошибка при получении данных с сервера.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServers();
  }, []);

  const handleToggleStatus = async (vps: Vps) => {
    const action = vps.status === "OK" ? "stop" : "start";

    setProcessingIds(prev => ({ ...prev, [vps.id]: true }));

    try {
      const res = await fetch(`/api/vps/setstatus?type=${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: vps.id }), 
      });

      if (!res.ok) throw new Error("Не удалось изменить статус");

      setServers(prev => prev.map(s =>
        s.id === vps.id ? { ...s, status: action === "stop" ? "STOP" : "OK" } : s
      ));
    } catch (err) {
      alert(`Ошибка при попытке ${action === "stop" ? "остановить" : "запустить"} сервер.`);
    } finally {
      setProcessingIds(prev => ({ ...prev, [vps.id]: false }));
    }
  };

  const handleDeleteVps = async (id: string) => {
    if (!confirm("Вы уверены, что хотите удалить этот VPS? Это действие необратимо.")) return;

    setProcessingIds(prev => ({ ...prev, [id]: true }));

    try {
      const res = await fetch("/api/vps/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      if (!res.ok) throw new Error("Ошибка при удалении");

      setServers(prev => prev.map(s =>
        s.id === id ? { ...s, status: "DELETING" } : s
      ));
    } catch (err) {
      alert("Не удалось запустить процесс удаления сервера.");
    } finally {
      setProcessingIds(prev => ({ ...prev, [id]: false }));
    }
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "OK":
        return <Badge className="bg-emerald-500 hover:bg-emerald-600">Активен</Badge>;
      case "STOP":
        return <Badge variant="secondary" className="bg-gray-500 text-white hover:bg-gray-600">Остановлен</Badge>;
      case "PENDING":
        return <Badge variant="outline" className="text-amber-500 border-amber-500 animate-pulse">Создание...</Badge>;
      case "DELETING":
        return <Badge variant="destructive" className="animate-pulse">Удаление...</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Загружаем ваши виртуальные машины...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12 text-destructive">
        <p className="font-semibold">{error}</p>
        <Button variant="outline" className="mt-4" onClick={fetchServers}>Попробовать снова</Button>
      </div>
    );
  }

  return (
    <div className="container max-w-4xl mx-auto py-10 px-4 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Мои серверы</h1>
          <p className="text-sm text-muted-foreground">Управление запущенными виртуальными машинами и их конфигурацией.</p>
        </div>
        <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
          Всего: {servers.length}
        </span>
      </div>

      {servers.length === 0 ? (
        <Card className="border-dashed py-12 text-center">
          <CardContent className="space-y-4">
            <div className="bg-muted p-3 rounded-full w-12 h-12 mx-auto flex items-center justify-center">
              <Server className="text-muted-foreground w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="font-medium text-lg">У вас пока нет активных VPS</p>
              <p className="text-sm text-muted-foreground">Создайте свой первый сервер прямо сейчас.</p>
            </div>
            <Button onClick={() => window.location.href = "/create"}>Создать VPS</Button>
          </CardContent>
        </Card>
      ) : (
        <Accordion  className="w-full space-y-3">
          {servers.map((vps) => {
            const isBusy = processingIds[vps.id] || vps.status === "PENDING" || vps.status === "DELETING";

            return (
              <AccordionItem
                key={vps.id}
                value={vps.id}
                className="border rounded-lg px-4 bg-card shadow-sm data-[state=open]:border-primary/50 transition-all"
              >
                <AccordionTrigger className="hover:no-underline py-4">
                  <div className="flex flex-1 items-center justify-between text-left pr-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-md ${vps.status === "OK" ? "bg-emerald-500/10 text-emerald-500" : "bg-muted text-muted-foreground"}`}>
                        <Server className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-semibold text-sm flex items-center gap-2">
                          VPS-{vps.id.slice(0, 8)}
                          <span className="text-xs font-normal text-muted-foreground hidden sm:inline">({vps.os.toUpperCase()})</span>
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Globe className="w-3 h-3" /> {vps.ip || "Назначение IP..."}
                        </div>
                      </div>
                    </div>
                    <div>
                      {renderStatusBadge(vps.status)}
                    </div>
                  </div>
                </AccordionTrigger>

                <AccordionContent className="pt-2 pb-4 border-t border-muted mt-2 space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm bg-muted/40 p-3 rounded-lg">
                    <div className="space-y-0.5">
                      <span className="text-xs text-muted-foreground flex items-center gap-1"><Cpu className="w-3 h-3" /> Процессор</span>
                      <p className="font-medium">{vps.vcpu} vCPU</p>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-xs text-muted-foreground flex items-center gap-1"><Layers className="w-3 h-3" /> Память</span>
                      <p className="font-medium">{vps.ram} GB RAM</p>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-xs text-muted-foreground flex items-center gap-1"><HardDrive className="w-3 h-3" /> Диск</span>
                      <p className="font-medium">{vps.storage} GB NVMe</p>
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-xs text-muted-foreground flex items-center gap-1"><Calendar className="w-3 h-3" /> Создан</span>
                      <p className="font-medium text-xs">
                        {new Date(vps.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <div className="flex items-center gap-2">
                      {vps.status === "OK" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleToggleStatus(vps)}
                          disabled={isBusy}
                          className="text-amber-500 hover:text-amber-600 border-amber-500/20 hover:bg-amber-500/5"
                        >
                          {processingIds[vps.id] ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : <Square className="w-4 h-4 mr-1.5 fill-current" />}
                          Остановить
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleToggleStatus(vps)}
                          disabled={isBusy || vps.status === "DELETING"}
                          className="text-emerald-500 hover:text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/5"
                        >
                          {processingIds[vps.id] ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : <Play className="w-4 h-4 mr-1.5 fill-current" />}
                          Запустить
                        </Button>
                      )}
                    </div>

                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleDeleteVps(vps.id)}
                      disabled={isBusy}
                    >
                      <Trash2 className="w-4 h-4 mr-1.5" />
                      Удалить сервер
                    </Button>
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      )}
    </div>
  );
}