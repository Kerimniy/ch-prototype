import { useState, useEffect } from "react";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Server, Cpu, HardDrive, ShieldAlert, CheckCircle2, Loader2 } from "lucide-react";

interface PricingConfig {
    vcpu: number;
    ram: number;
    storage: number;
    mincost: number;
}

const BASE_PLANS = [
    { id: "eco", name: "Начальный", vcpu: 1, ram: 2, storage: 15, desc: "Для небольших проектов и тестов" },
    { id: "standard", name: "Стандарт", vcpu: 2, ram: 4, storage: 30, desc: "Идеально для веб-сайтов и API" },
    { id: "pro", name: "Продвинутый", vcpu: 4, ram: 8, storage: 50, desc: "Для высоких нагрузок и БД" },
];

export default function CreateVpsPage() {
    const [name, setName] = useState("");
    const [cpu, setCpu] = useState(1);
    const [ram, setRam] = useState(2);
    const [disk, setDisk] = useState(15);
    const [os, setOs] = useState<string|null>("");
    const [selectedPlan, setSelectedPlan] = useState<string | null>("eco");

    const [pricing, setPricing] = useState<PricingConfig | null>(null);
    const [loadingPricing, setLoadingPricing] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

    useEffect(() => {
        fetch("/api/vps/pricing")
            .then((res) => {
                if (!res.ok) throw new Error("Не удалось загрузить конфигурацию цен");
                return res.json();
            })
            .then((data: PricingConfig) => {
                setPricing(data);
                setLoadingPricing(false);
            })
            .catch((err) => {
                console.error(err);
                setPricing({ vcpu: 200, ram: 250, storage: 50, mincost: 300 });
                setLoadingPricing(false);
            });
    }, []);

    const handleSelectPlan = (plan: typeof BASE_PLANS[0]) => {
        setSelectedPlan(plan.id);
        setCpu(plan.vcpu);
        setRam(plan.ram);
        setDisk(plan.storage);
    };

    const handleCustomChange = (type: "cpu" | "ram" | "disk", val: number) => {
        setSelectedPlan("custom");
        if (type === "cpu") setCpu(val);
        if (type === "ram") setRam(val);
        if (type === "disk") setDisk(val);
    };

    const currentPrice = pricing
        ? cpu * pricing.vcpu + ram * pricing.ram + disk * pricing.storage
        : 0;

    const handleCreateVps = async () => {
        setStatus(null);

        if (!os) {
            setStatus({ type: "error", text: "Пожалуйста, выберите операционную систему." });
            return;
        }

        if (pricing && currentPrice < pricing.mincost) {
            setStatus({ type: "error", text: `Минимальная стоимость заказа должна быть не менее ${pricing.mincost} попугаев.` });
            return;
        }

        setIsSubmitting(true);

        const payload = {
            vcpu: cpu,
            ram: ram,
            storage: disk,
            os: os
        };

        try {
            const response = await fetch("/api/vps/create", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (response.ok) {
                setStatus({ type: "success", text: "Запрос принят успешно" });
            } else if (response.status === 403) {
                const text = await response.text();
                setStatus({ type: "error", text: text || "Недостаточно средств или доступ запрещен." });
            } else if (response.status === 400) {
                setStatus({ type: "error", text: "Ошибка валидации параметров или цена ниже минимальной." });
            } else if (response.status === 401) {
                setStatus({ type: "error", text: "Вы не авторизованы. Войдите в систему." });
            } else {
                setStatus({ type: "error", text: "Что-то пошло не так на сервере. Попробуйте позже." });
            }
        } catch (error) {
            setStatus({ type: "error", text: "Ошибка сети. Не удалось связаться с сервером." });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loadingPricing) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Загружаем актуальные тарифы...</p>
            </div>
        );
    }

    return (
        <div className="container  mx-auto py-10 px-4 space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Создание виртуального сервера</h1>
                <p className="text-muted-foreground mt-1">Выберите готовый тариф или соберите индивидуальную конфигурацию.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardContent className="pt-6">
                            <label className="text-sm font-medium">Название сервера (опционально)</label>
                            <Input
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="my-awesome-vps"
                                className="mt-2"
                            />
                        </CardContent>
                    </Card>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {BASE_PLANS.map((plan) => (
                            <Card
                                key={plan.id}
                                className={`cursor-pointer transition-all border-2 ${selectedPlan === plan.id ? "border-primary bg-primary/5" : "border-muted hover:border-muted-foreground/50"
                                    }`}
                                onClick={() => handleSelectPlan(plan)}
                            >
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-lg">{plan.name}</CardTitle>
                                    <CardDescription className="text-xs">{plan.desc}</CardDescription>
                                </CardHeader>
                                <CardContent className="text-xs space-y-1 text-muted-foreground">
                                    <div className="flex items-center gap-1"><Cpu className="w-3 h-3" /> {plan.vcpu} vCPU</div>
                                    <div className="flex items-center gap-1"><Server className="w-3 h-3" /> {plan.ram} GB ОЗУ</div>
                                    <div className="flex items-center gap-1"><HardDrive className="w-3 h-3" /> {plan.storage} GB NVMe</div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Настройка ресурсов</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div>
                                <div className="flex justify-between mb-2 text-sm font-medium">
                                    <span className="flex items-center gap-2"><Cpu className="w-4 h-4" /> Процессор (vCPU)</span>
                                    <span className="text-primary font-bold">{cpu}</span>
                                </div>
                                <Slider
                                    value={[cpu]}
                                    onValueChange={(value) => handleCustomChange("cpu", Array.isArray(value) ? value[0] : value)}
                                    min={1}
                                    max={8}
                                    step={1}
                                />
                            </div>

                            <div>
                                <div className="flex justify-between mb-2 text-sm font-medium">
                                    <span className="flex items-center gap-2"><Server className="w-4 h-4" /> Оперативная память (ОЗУ)</span>
                                    <span className="text-primary font-bold">{ram} GB</span>
                                </div>
                                <Slider
                                    value={[ram]}
                                    onValueChange={(value) => handleCustomChange("ram", Array.isArray(value) ? value[0] : value)}
                                    min={1}
                                    max={16}
                                    step={1}
                                />
                            </div>

                            <div>
                                <div className="flex justify-between mb-2 text-sm font-medium">
                                    <span className="flex items-center gap-2"><HardDrive className="w-4 h-4" /> Накопитель (Storage)</span>
                                    <span className="text-primary font-bold">{disk} GB</span>
                                </div>
                                <Slider
                                    value={[disk]}
                                    onValueChange={(value) => handleCustomChange("disk", Array.isArray(value) ? value[0] : value)}
                                    min={5}
                                    max={50}
                                    step={1}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="pt-6">
                            <label className="text-sm font-medium mb-2 block">Операционная система</label>
                            <Select value={os} onValueChange={setOs}>
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Выберите дистрибутив ОС" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ubuntu">Ubuntu 22.04 LTS</SelectItem>
                                    <SelectItem value="debian">Debian 11</SelectItem>
                                    <SelectItem value="centos">CentOS Stream 9</SelectItem>
                                </SelectContent>
                            </Select>
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-4">
                    <Card className="sticky top-6 border-primary/40 shadow-md">
                        <CardHeader>
                            <CardTitle>Итоговая конфигурация</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="text-sm space-y-2 border-b pb-4">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Процессор:</span>
                                    <span className="font-medium">{cpu} x vCPU</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Память:</span>
                                    <span className="font-medium">{ram} GB RAM</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Диск:</span>
                                    <span className="font-medium">{disk} GB NVMe</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">ОС:</span>
                                    <span className="font-medium">{os ? os.toUpperCase() : "Не выбрана"}</span>
                                </div>
                            </div>

                            <div className="flex justify-between items-baseline pt-2">
                                <span className="text-base font-semibold">Стоимость:</span>
                                <div className="text-right">
                                    <span className="text-2xl font-bold text-primary">{currentPrice}</span>
                                    <span className="text-xs text-muted-foreground block">попугаев / мес</span>
                                </div>
                            </div>

                            {status && (
                                <div className={`p-3 rounded-lg text-sm flex gap-2 items-start ${status.type === "success" ? "bg-emerald-500/10 text-emerald-500" : "bg-destructive/10 text-destructive"
                                    }`}>
                                    {status.type === "success" ? <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /> : <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />}
                                    <span>{status.text}</span>
                                </div>
                            )}

                            <Button
                                className="w-full text-base py-5 font-semibold"
                                size="lg"
                                onClick={handleCreateVps}
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Создание...
                                    </>
                                ) : (
                                    "Создать VPS"
                                )}
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}