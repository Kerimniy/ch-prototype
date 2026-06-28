import { useState } from "react";

import { Button } from "../components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { detectType } from "@/services/detectType";
import { sendRequest } from "@/services/user";
import type { UserStruct, ChangeUserStatus } from "@/services/user";
export default function GetUser() {

    interface _getUser {
        type: string;
        query: string;

    }

    const [query, setQuery] = useState("")
    const [disabled, setDisabled] = useState(true)
    const [quser, setQuser] = useState<UserStruct | null>(null)

    const [isLoading, setIsLoading] = useState(false);
    const [statusMessage, setStatusMessage] = useState<{ text: string; isError: boolean } | null>(null);

    const startRequest = () => {
        setIsLoading(true);
        setStatusMessage(null);
    };

    const checkInput = async (e: string) => {
        if (detectType(e) !== "unknown") {
            setDisabled(false)
        }
        else {
            setDisabled(true)
        }
    }

    const getUserRequest = async (e: React.FormEvent|null) => {
        e?.preventDefault();
        startRequest();

        const loginPayload: _getUser = {
            type: detectType(query),
            query: query,
        };

        try {
            const result = await sendRequest("/api/get-user", loginPayload);

            setQuser(result)
        } catch (err: any) {
            setStatusMessage({ text: err.message || "Ошибка при поиске", isError: true });
        } finally {
            setIsLoading(false);
        }
    };

    const changeStatusRequest = async (e: React.FormEvent) => {
        e.preventDefault();
        startRequest();

        const newstatus = (quser?.status === "OK" ? "BLOCKED" : "OK")

        const payload: ChangeUserStatus = {
            newstatus: newstatus,
            email: (quser?.email || ""),
        };

        try {
            const result = await sendRequest("/api/auth/change-status", payload);

            getUserRequest(null)
           

        } catch (err: any) {
            setStatusMessage({ text: err.message || "Ошибка при смене статуса", isError: true });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col gap-4">
            {statusMessage && (
                <div className={`p-3 rounded-md text-sm font-medium border max-w-lg w-full text-center ${statusMessage.isError
                    ? 'bg-destructive/10 text-destructive border-destructive/20'
                    : 'bg-green-500/10 text-green-600 border-green-500/20'
                    }`}>
                    {statusMessage.text}
                </div>
            )}
            <Card>
                <CardHeader>
                    <CardTitle>Управление пользователями</CardTitle>
                </CardHeader>

                <CardContent className="space-y-6">
                    <div>
                        <label className="text-sm font-medium">
                            Поиск пользователя по email, домену или ip адресу его VPS
                        </label>

                        <Input
                            placeholder="user@example.com or example.com or 1001:0db8:85a3::8a2e:0370:7334"
                            className="mt-2"
                            value={query}
                            onChange={(e) => { setQuery(e.target.value); checkInput(e.target.value) }}
                        />
                    </div>

                    <Button onClick={getUserRequest} disabled={disabled}>
                        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : ""}
                        Найти пользователя

                    </Button>
                </CardContent>

            </Card>
            {quser !== null && <AccountInfo user={quser} isLoading={isLoading} changeStatusRequest={changeStatusRequest} />}
        </div>

    );
}

function AccountInfo({ user, isLoading, changeStatusRequest }: { user: UserStruct, isLoading: boolean, changeStatusRequest: (e: React.FormEvent) => Promise<void> }) {

    return (
        <Card className="max-w-lg p-4">

            <h2 className="text-lg font-semibold mb-4">
                Информация о пользователе
            </h2>

            <div className="space-y-2">

                <div>
                    <b>Ник:</b> {user?.username}
                </div>

                <div>
                    <b>Email:</b> {user?.email}
                </div>

                <div>
                    <b>Дата регистрации:</b> {(user?.createdAt||"").slice(0, 10)}
                </div>

                <div>
                    <b>Роль:</b> {user?.role}
                </div>

                <div>
                    <b>UUID:</b> {user?.id}
                </div>

                <div>
                    <b>Статус:</b> {user?.status}
                </div>

                <div>
                    <b>Баланс:</b> {user?.balance}
                </div>

            </div>
            <div>
                {user?.role !== "ADMIN" && <Button disabled={isLoading} onClick={(e) => { changeStatusRequest(e) }}>
                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : ""}

                    {user?.status == "OK" && "Заблокировать"}
                    {user?.status == "BLOCKED" && "Разблокировать"}
                </Button>}


            </div>

        </Card>
    );
}