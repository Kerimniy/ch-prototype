import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Pencil, Trash2 } from "lucide-react"
import { Textarea } from "@/components/ui/textarea"
import { Plus } from "lucide-react"
import { useAuth } from "@/App"
import { useState } from "react"
import { Loader2 } from "lucide-react";
import { sendRequest } from "@/services/user"
import { Accordion, AccordionItem, AccordionContent, AccordionTrigger, EmptyAccordionTrigger } from "@/components/ui/accordion"

import { useEffect } from "react"

type Article = {
    content: string
    date: string
    id: string

}
type UpdateArticle = {
    content: string
    id: string

}
type DeleteArticle = {
    id: string

}


type CreateArticle = {
    content: string
}
export default function NewsPanel({
    
}) {

    const { user } = useAuth()
    const [editingIndex, setEditingIndex] = useState<number | null>(null)
    const [editText, setEditText] = useState("")
    const [editID, setEditID] = useState("")

    function resetEdit(){
        setEditID("")
        setEditingIndex(null)
        setEditText("")
    }

    const [isLoading, setIsLoading] = useState(false);
    const [statusMessage, setStatusMessage] = useState<{ text: string; isError: boolean } | null>(null);

    const startRequest = () => {
        setIsLoading(true);
        setStatusMessage(null);
    };

    const [articles, setArticles] = useState([{} as Article]);

    useEffect(() => {
        fetch("/api/news/")
            .then(r => r.json())
            .then(data => setArticles(data || [{} as Article]))
            .catch(console.error);
    }, []);

    function updateNews(){
        fetch("/api/news/")
            .then(r => r.json())
            .then(data => setArticles(data || [{} as Article]))
            .catch(console.error);
    }

    async function createArticle() {
        if (!newText.trim()) return
        startRequest()
        try {
            const data: CreateArticle = { content: newText }
            await sendRequest("/api/news/create", data)
            setStatusMessage({ text: "Новость успешно создана", isError: false })
            setNewText("")
            
            setIsOpenCreate(false)
            updateNews()
        } catch (error) {
            setStatusMessage({
                text: error instanceof Error ? error.message : "Ошибка при создании",
                isError: true
            })
        } finally {
            setTimeout(() => setStatusMessage(null), 7500)
            resetEdit()

            setIsLoading(false)
        }
    }

    async function updateArticle() {
        startRequest()
        try {
            const data: UpdateArticle = { content: editText, id: editID }
            await sendRequest("/api/news/update", data)
            setStatusMessage({ text: "Новость обновлена", isError: false })
            setEditingIndex(null)

            updateNews()
        } catch (error) {
            setStatusMessage({
                text: error instanceof Error ? error.message : "Ошибка при обновлении",
                isError: true
            })
        } finally {
            resetEdit()

            setTimeout(()=>setStatusMessage(null),7500)
            setIsLoading(false)
        }
    }

    async function deleteArticle(id: string) {
        startRequest()
        try {
            const data: DeleteArticle = { id: id }
            await sendRequest("/api/news/delete", data)
            setStatusMessage({ text: "Новость удалена", isError: false })

            updateNews()
        } catch (error) {
            setStatusMessage({
                text: error instanceof Error ? error.message : "Ошибка при удалении",
                isError: true
            })
        } finally {
            setTimeout(() => setStatusMessage(null), 7500)
            resetEdit()

            setIsLoading(false)
        }
    }
    const [isOpenCreate, setIsOpenCreate] = useState(false)
    const [newText, setNewText] = useState("")

    return (
        <Card>
            <CardHeader>
                <CardTitle>Важные новости</CardTitle>
            </CardHeader>
            {statusMessage && (
                <div className={`p-3 rounded-md text-sm   w-full text-center ${statusMessage.isError
                    ? 'text-destructive'
                    : 'text-green-600'
                    }`}>
                    {statusMessage.text}
                </div>
            )}
            {user?.role === "ADMIN" && (

                <Accordion>
                    <AccordionItem onOpenChange={setIsOpenCreate} className="ml-4 mr-4 pt-2 pb-2 border-t-1 border-b-1">
                        <EmptyAccordionTrigger>
                            <Button variant="outline" className="flex items-center gap-2 justify-start">
                                <Plus
                                    className={`h-4 w-4 transition-transform duration-300 ${isOpenCreate ? 'rotate-135' : 'rotate-0'}`}
                                />
                                <span>Добавить новость</span>
                            </Button>
                        </EmptyAccordionTrigger>
                        <AccordionContent className="mt-4 space-y-4">
                            <Textarea
                                placeholder="Введите текст новости..."
                                value={newText}
                                onChange={(e) => setNewText(e.target.value)}
                                disabled={isLoading}
                            />
                            <Button onClick={createArticle} disabled={isLoading || !newText.trim()}>
                                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Опубликовать"}
                            </Button>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            )}

         

            <CardContent>
                <div className="space-y-4">

                    {articles.length === 0 && (
                        <div className="text-sm text-muted-foreground">
                            Новостей пока нет
                        </div>
                    )}
                    <Accordion>
                        {articles.map((article, index) => (
                            <AccordionItem key={index} data-open={editingIndex === index} className="p-2">

                                <div className="flex justify-between">

                                    <div>
                                        <div
                                            dangerouslySetInnerHTML={{
                                                __html: article.content
                                            }}
                                        />
                                        <p className="text-muted-foreground">
                                            {article.date?.slice(0, 10)}
                                        </p>
                                    </div>
                                    {user?.role == "ADMIN" &&
                                        <div className="flex flex-row gap-4 items-center">

                                            <EmptyAccordionTrigger

                                                onClick={() => {
                                                    setEditID(article.id)
                                                    setEditText(article.content)
                                                    setEditingIndex(
                                                        editingIndex === index
                                                            ? null
                                                            : index
                                                    )
                                                }}
                                            >
                                                <Button size="icon" variant="outline">
                                                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}
                                                </Button>
                                            </EmptyAccordionTrigger>
                                            <Button
                                                variant="destructive"

                                                onClick={() => deleteArticle(article.id)}
                                            >
                                                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}

                                            </Button>

                                        </div>
                                    }
                                </div>

                                {user?.role == "ADMIN" &&
                                    <AccordionContent>
                                        <div className="mt-4 space-y-4">

                                            <Textarea
                                                value={editText}
                                                onChange={(e) =>
                                                    setEditText(e.target.value)
                                                }
                                            />

                                            <Button onClick={updateArticle}>
                                                Сохранить
                                            </Button>

                                        </div>
                                    </AccordionContent>
                                }
                            </AccordionItem>
                        ))}
                    </Accordion>
                </div>
            </CardContent>
        </Card>
    )
}