import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from "@/components/ui/alert-dialog" // Добавлен импорт AlertDialog
import { Loader2, Globe, CheckCircle2, AlertCircle, ChevronLeft, ChevronRight, Trash2 } from "lucide-react" // Добавлена иконка Trash2
import { useState, useEffect } from "react"
import { sendRequest } from "@/services/user"
import { detectType } from "@/services/detectType"

type Domain = {
    domain: string
    createdAt: string
    updatedAt: string
    ns1: string
    ns2: string
    owner: string
}

type ChangeDomain = {
    domain: string
    ns1: string
    ns2: string
}

type DomainAction = {
    domain: string
}

const DOMAINS_PER_PAGE = 12

export default function DomainsPage() {
    const [domains, setDomains] = useState<Domain[]>([])

    const [currentPage, setCurrentPage] = useState(1)

    const [searchDomain, setSearchDomain] = useState("")
    const [checkedDomain, setCheckedDomain] = useState<string | null>(null)
    const [isAvailable, setIsAvailable] = useState<boolean>(false)
    const [regNs1, setRegNs1] = useState("")
    const [regNs2, setRegNs2] = useState("")

    const [nsChanges, setNsChanges] = useState<Record<string, { ns1: string; ns2: string }>>({})
    const [isLoading, setIsLoading] = useState(false)
    const [statusMessage, setStatusMessage] = useState<{ text: string; isError: boolean } | null>(null)

    const startRequest = () => {
        setIsLoading(true)
        setStatusMessage(null)
    }

    useEffect(() => {
        if (statusMessage) {
            const timer = setTimeout(() => setStatusMessage(null), 4000)
            return () => clearTimeout(timer)
        }
    }, [statusMessage])

    useEffect(() => {
        loadUserDomains()
    }, [currentPage])

    async function loadUserDomains() {
        try {
            setIsLoading(true)
            const response = await sendRequest(`/api/domains/get?page=${currentPage}`, {})
            if (Array.isArray(response)) {
                setDomains(response)

                const initialNsStates: Record<string, { ns1: string; ns2: string }> = {}
                response.forEach((d) => {
                    initialNsStates[d.domain] = { ns1: d.ns1, ns2: d.ns2 }
                })
                setNsChanges(initialNsStates)
            }
        } catch (error) {
            setStatusMessage({
                text: error instanceof Error ? error.message : "Не удалось загрузить список доменов",
                isError: true,
            })
        } finally {
            setIsLoading(false)
        }
    }

    async function checkDomain() {
        if (!searchDomain.trim()) return
        startRequest()
        try {
            const data: DomainAction = { domain: searchDomain.trim() }
            const result = await sendRequest("/api/domains/check", data)
            setIsAvailable(result === "204")
            setCheckedDomain(searchDomain.trim())
            if (!(result === "204")) {
                setStatusMessage({ text: "Домен занят", isError: true })
            }
        } catch (error) {
            setStatusMessage({
                text: error instanceof Error ? error.message : "Ошибка при проверке домена",
                isError: true,
            })
        } finally {
            setIsLoading(false)
        }
    }

    async function registerDomain() {
        if (!checkedDomain) return
        startRequest()
        try {
            if (detectType(regNs1) !== "domain" && detectType(regNs2) !== "domain") {
                throw new Error('Ошибка регистрации домена: Неверные NS');
            }
            const data: ChangeDomain = {
                domain: checkedDomain,
                ns1: regNs1 || "",
                ns2: regNs2 || "",
            }
            await sendRequest("/api/domains/new", data)
            setStatusMessage({ text: `Домен ${checkedDomain} успешно зарегистрирован!`, isError: false })
            setSearchDomain("")
            setCheckedDomain(null)
            setRegNs1("")
            setRegNs2("")

            if (currentPage === 1) {
                await loadUserDomains()
            } else {
                setCurrentPage(1)
            }
        } catch (error) {
            setStatusMessage({
                text: error instanceof Error ? error.message : "Ошибка регистрации домена",
                isError: true,
            })
        } finally {
            setIsLoading(false)
        }
    }

    async function updateDomainNs(domainName: string) {
        const currentChanges = nsChanges[domainName]
        if (!currentChanges) return
        startRequest()
        try {
            if (detectType(currentChanges.ns1) !== "domain" && detectType(currentChanges.ns2) !== "domain") {
                throw new Error('Ошибка регистрации домена: Неверные NS');
            }

            const data: ChangeDomain = {
                domain: domainName,
                ns1: currentChanges.ns1,
                ns2: currentChanges.ns2,
            }
            await sendRequest("/api/domains/update", data)
            setStatusMessage({ text: `NS-серверы для ${domainName} обновлены`, isError: false })
            await loadUserDomains()
        } catch (error) {
            setStatusMessage({
                text: error instanceof Error ? error.message : "Ошибка при обновлении NS",
                isError: true,
            })
        } finally {
            setIsLoading(false)
        }
    }

    async function renewDomain(domainName: string) {
        startRequest()
        try {
            const data: DomainAction = { domain: domainName }
            await sendRequest("/api/domains/renew", data)
            setStatusMessage({ text: `Домен ${domainName} успешно продлен`, isError: false })
            await loadUserDomains()
        } catch (error) {
            setStatusMessage({
                text: error instanceof Error ? error.message : "Ошибка при продлении домена",
                isError: true,
            })
        } finally {
            setIsLoading(false)
        }
    }

    async function deleteDomain(domainName: string) {
        startRequest()
        try {
            const data: DomainAction = { domain: domainName }
            await sendRequest("/api/domains/delete", data)
            setStatusMessage({ text: `Домен ${domainName} успешно удален`, isError: false })

            if (domains.length === 1 && currentPage > 1) {
                setCurrentPage(prev => prev - 1)
            } else {
                await loadUserDomains()
            }
        } catch (error) {
            setStatusMessage({
                text: error instanceof Error ? error.message : "Ошибка при удалении домена",
                isError: true,
            })
        } finally {
            setIsLoading(false)
        }
    }

    const getExpiryDateStr = (createdAtStr: string) => {
        const date = new Date(createdAtStr)
        date.setFullYear(date.getFullYear() + 1)
        return date.toISOString().split('T')[0]
    }

    const isRenewAllowed = (createdAtStr: string) => {
        const expiryDate = new Date(createdAtStr)
        expiryDate.setFullYear(expiryDate.getFullYear() + 1)
        const diffTime = expiryDate.getTime() - new Date().getTime()
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
        return diffDays <= 60 && diffDays > 0
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6 p-4">
            {statusMessage && (
                <div className={`p-3 rounded-md text-sm font-medium border flex items-center gap-2 transition-all duration-300 ${statusMessage.isError ? 'bg-destructive/10 text-destructive border-destructive/20' : 'bg-green-500/10 text-green-600 border-green-500/20'
                    }`}>
                    {statusMessage.isError ? <AlertCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                    <span>{statusMessage.text}</span>
                </div>
            )}

            <div className="flex flex-col gap-4">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Globe className="h-5 w-5" />
                            <span>Зарегистрировать домен</span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="flex gap-2">
                            <Input
                                className="rounded-lg"
                                placeholder="example.com"
                                value={searchDomain}
                                onChange={(e) => setSearchDomain(e.target.value)}
                                disabled={isLoading}
                            />
                            <Button onClick={checkDomain} disabled={isLoading || !searchDomain.trim()}>
                                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Проверить"}
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {checkedDomain && isAvailable && (
                    <Card className="p-4 border-green-500/30 bg-green-500/5 space-y-4">
                        <div className="flex items-center gap-2 text-green-600 font-medium">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Домен <strong>{checkedDomain}</strong> доступен для регистрации!</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Input placeholder="ns1.example.com" value={regNs1} onChange={(e) => setRegNs1(e.target.value)} disabled={isLoading} />
                            <Input placeholder="ns2.example.com" value={regNs2} onChange={(e) => setRegNs2(e.target.value)} disabled={isLoading} />
                        </div>
                        <Button className="w-full sm:w-auto" onClick={registerDomain} disabled={isLoading}>
                            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Зарегистрировать"}
                        </Button>
                    </Card>
                )}
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Мои домены</CardTitle>
                </CardHeader>
                <CardContent>
                    {domains.length === 0 ? (
                        <div className="text-sm text-muted-foreground py-4 text-center">
                            {currentPage > 1 ? "На этой странице нет доменов." : "У вас пока нет зарегистрированных доменов."}
                        </div>
                    ) : (
                        <Accordion className="w-full">
                            {domains.map((domainObj) => {
                                const domainName = domainObj.domain
                                return (
                                    <AccordionItem key={domainName} value={domainName}>
                                        <AccordionTrigger className="hover:no-underline">
                                            <div className="flex items-center gap-4 text-left">
                                                <span className="font-medium">{domainName}</span>
                                                <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                                                    до {getExpiryDateStr(domainObj.updatedAt)}
                                                </span>
                                            </div>
                                        </AccordionTrigger>
                                        <AccordionContent className="space-y-4 pt-2 pb-4">
                                            <p className="text-sm text-muted-foreground">
                                                Дата регистрации: {new Date(domainObj.createdAt).toLocaleDateString()}
                                            </p>
                                            <div className="space-y-2">
                                                <label className="text-xs font-medium text-muted-foreground">Настройки DNS-серверов:</label>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                    <Input
                                                        placeholder="ns1.example.com"
                                                        value={nsChanges[domainName]?.ns1 ?? ""}
                                                        onChange={(e) => setNsChanges(prev => ({
                                                            ...prev,
                                                            [domainName]: { ...prev[domainName]!, ns1: e.target.value }
                                                        }))}
                                                        disabled={isLoading}
                                                    />
                                                    <Input
                                                        placeholder="ns2.example.com"
                                                        value={nsChanges[domainName]?.ns2 ?? ""}
                                                        onChange={(e) => setNsChanges(prev => ({
                                                            ...prev,
                                                            [domainName]: { ...prev[domainName]!, ns2: e.target.value }
                                                        }))}
                                                        disabled={isLoading}
                                                    />
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap gap-2 pt-2">
                                                <Button size="sm" onClick={() => updateDomainNs(domainName)} disabled={isLoading}>
                                                    Изменить NS
                                                </Button>
                                                <Button size="sm" variant="outline" disabled={isLoading || !isRenewAllowed(domainObj.createdAt)} onClick={() => renewDomain(domainName)}>
                                                    Продлить
                                                </Button>

                                                <AlertDialog>
                                                    <AlertDialogTrigger>
                                                        <Button size="sm" variant="destructive" disabled={isLoading}>
                                                            <Trash2 className="h-4 w-4 mr-1" />
                                                            Удалить
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Вы уверены, что хотите удалить домен?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                Это действие необратимо. Домен <strong>{domainName}</strong> будет навсегда удален из вашей панели управления.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Отмена</AlertDialogCancel>
                                                            <AlertDialogAction
                                                                onClick={() => deleteDomain(domainName)}
                                                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                                            >
                                                                Удалить
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>
                                )
                            })}
                        </Accordion>
                    )}

                    <div className="flex items-center justify-between mt-6 pt-4 border-t">
                        <div className="text-sm text-muted-foreground">
                            Страница {currentPage}
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1 || isLoading}
                            >
                                <ChevronLeft className="h-4 w-4 mr-1" />
                                Назад
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage(prev => prev + 1)}
                                disabled={domains.length < DOMAINS_PER_PAGE || isLoading}
                            >
                                Вперед
                                <ChevronRight className="h-4 w-4 ml-1" />
                            </Button>
                        </div>
                    </div>

                </CardContent>
            </Card>
        </div>
    )
}