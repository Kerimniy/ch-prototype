import React, { useState } from 'react';

import { Button } from "../components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Link } from "react-router-dom";
import { Routes, Route } from "react-router-dom";
import { PasswordInput } from "@/components/PasswordInput";
import { Loader2 } from "lucide-react";
import { useAuth } from '@/App';

import type { RegisterData, ResetPasswordData, LoginData } from "@/services/user"
import { authService } from "@/services/user"
import { useNavigate } from 'react-router-dom';
export default function Auth() {
const navigate = useNavigate()
    const { updateUser } = useAuth();


    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [name, setName] = useState("");
    const [code, setCode] = useState("");

    const [isLoading, setIsLoading] = useState(false);
    const [statusMessage, setStatusMessage] = useState<{ text: string; isError: boolean } | null>(null);

    const validateEmail = (emailStr: string) => /^\S+@\S+\.\S+$/.test(emailStr);
    const isPasswordValid = password.length >= 6;
    const isCodeValid = code.length === 6;

    const isLoginDisabled = isLoading || !validateEmail(email) || !isPasswordValid;
    const isRegisterDisabled = isLoading || !validateEmail(email) || !isPasswordValid || !isCodeValid || !name.trim();
    const isResetDisabled = isLoading || !validateEmail(email) || !isPasswordValid || !isCodeValid;

    const startRequest = () => {
        setIsLoading(true);
        setStatusMessage(null);
    };



    const loginSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        startRequest();

        const loginPayload: LoginData = {
            email: email,
            password: password,
        };

        try {
            const result = await authService.login(loginPayload);
            setStatusMessage({ text: "Успешный вход!", isError: false });
            updateUser()
            navigate("/")
        } catch (err: any) {
            setStatusMessage({ text: err.message || "Ошибка при входе", isError: true });
        } finally {
            setIsLoading(false);
        }
    };

    const registerSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        startRequest();

        const regPayload: RegisterData = {
            email: email,
            password: password,
            username: name,
            code: code
        };

        try {
            const result = await authService.register(regPayload);
            setStatusMessage({ text: "Регистрация успешна!", isError: false });
            updateUser()
            navigate("/")
        } catch (err: any) {
            setStatusMessage({ text: err.message || "Ошибка при регистрации", isError: true });
        } finally {
            setIsLoading(false);
        }
    };

    const resetSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        startRequest();

        const resetPayload: ResetPasswordData = {
            email: email,
            code: code,
            newPassword: password,
        };

        try {
            const result = await authService.resetPassword(resetPayload);
            setStatusMessage({ text: "Пароль успешно изменен!", isError: false });
        } catch (err: any) {
            setStatusMessage({ text: err.message || "Ошибка при сбросе пароля", isError: true });
        } finally {
            setIsLoading(false);
        }
    };

    const handleSendCode = async (type: 'reg' | 'reset') => {
        if (!validateEmail(email)) {
            setStatusMessage({ text: "Введите корректный Email для получения кода", isError: true });
            return;
        }
        setIsLoading(true);
        setStatusMessage(null);
        try {
            setStatusMessage({ text: "Код подтверждения отправлен на вашу почту!", isError: false });
        } catch (err: any) {
            setStatusMessage({ text: "Не удалось отправить код", isError: true });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex-col flex gap-4 w-full justify-center items-center min-h-[500px]">

            {statusMessage && (
                <div className={`p-3 rounded-md text-sm font-medium border max-w-sm w-full text-center ${statusMessage.isError
                    ? 'bg-destructive/10 text-destructive border-destructive/20'
                    : 'bg-green-500/10 text-green-600 border-green-500/20'
                    }`}>
                    {statusMessage.text}
                </div>
            )}

            <Routes>
                <Route path="/reg/" element={
                    <Card className="p-6 pt-0 w-full max-w-sm bg-glass">
                        <div className="flex flex-row justify-between p-4 pt-6 pb-2">
                            <p className="text-lg font-semibold">Регистрация</p>
                            <Link className="text-base text-primary hover:underline" to="/auth/login/">Войти</Link>
                        </div>
                        <form onSubmit={registerSubmit} className="p-4 flex flex-col gap-4">
                            <Input
                                placeholder="Имя"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                            <Input
                                placeholder="Email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                            <PasswordInput
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Пароль (мин. 6 симв.)"
                            />

                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => handleSendCode('reg')}
                                disabled={isLoading || !validateEmail(email)}
                            >
                                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Отправить код подтверждения"}
                            </Button>

                            <Input
                                placeholder="Код (6 цифр)"
                                type="text"
                                maxLength={6}
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                required
                            />
                            <Button type='submit' disabled={isRegisterDisabled}>
                                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Зарегистрироваться
                            </Button>
                        </form>
                    </Card>
                } />

                <Route path="/login/" element={
                    <Card className="p-6 pt-0 w-full max-w-sm bg-glass">
                        <div className="flex flex-row justify-between p-4 pt-6 pb-2">
                            <p className="text-lg font-semibold">Войти</p>
                            <Link className="text-base text-primary hover:underline" to="/auth/reg/">Регистрация</Link>
                        </div>
                        <div className="p-4">
                            <form onSubmit={loginSubmit} className="flex flex-col gap-4">
                                <Input
                                    placeholder="Email"
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                                <PasswordInput
                                    value={password}
                                    placeholder="Пароль"
                                    onChange={(e) => setPassword(e.target.value)}
                                />

                                <div className="text-right">
                                    <Link to="/auth/reset/" className="text-xs text-muted-foreground hover:text-primary hover:underline">
                                        Забыли пароль?
                                    </Link>
                                </div>

                                <Button type="submit" disabled={isLoginDisabled}>
                                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Войти
                                </Button>
                            </form>
                        </div>
                    </Card>
                } />

                <Route path="/reset/" element={
                    <Card className="p-6 pt-0 w-full max-w-sm bg-glass">
                        <div className="flex flex-row justify-between p-4 pt-6 pb-2">
                            <p className="text-lg font-semibold">Сброс пароля</p>
                            <Link className="text-base text-primary hover:underline" to="/auth/login/">Назад ко входу</Link>
                        </div>
                        <form onSubmit={resetSubmit} className="p-4 flex flex-col gap-4">
                            <Input
                                placeholder="Email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                            <PasswordInput
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Новый пароль (мин. 6 симв.)"
                            />

                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => handleSendCode('reset')}
                                disabled={isLoading || !validateEmail(email)}
                            >
                                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Отправить код"}
                            </Button>

                            <Input
                                placeholder="Код подтверждения (6 символов)"
                                type="text"
                                maxLength={6}
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                required
                            />

                            <Button type="submit" disabled={isResetDisabled}>
                                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Изменить пароль
                            </Button>
                        </form>
                    </Card>
                } />
            </Routes>
        </div>
    );
}