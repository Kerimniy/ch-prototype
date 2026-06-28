import { useState } from "react";

import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/PasswordInput";
import { Loader2 } from "lucide-react";
import type { ChangePasswordData } from "@/services/user"
import { authService } from "@/services/user"
import { useNavigate } from "react-router-dom";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useAuth } from '@/App';

export default function AccountPage() {
  const {user, updateUser } = useAuth();
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false);

  return (
    <div className="flex-col flex gap-4">
      <Card className="w-full p-4">
        <AccountInfo />
      </Card>
      <IncreaseBalance />

      <Card className="w-full p-4">
        <ChangePassword />
      </Card>

      <Card className="w-full p-4">
        <h2 className="text-lg font-semibold mb-4">Выход из аккаунта</h2>

        <div><Button onClick={() => { setIsLoading(true); authService.logout(() => setIsLoading(false)); updateUser(); navigate("/auth/login") }}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}

          Выйти из аккаунта
        </Button></div>
      </Card>

      {user?.role!=="ADMIN"  && <DeleteAccount />}


    </div>
  );
}

function IncreaseBalance() {
  return (
    <Card className="w-full p-4">
      <h2 className="text-lg font-semibold mb-4">Пополнить баланс</h2>
      <div className="flex flex-row gap-4 max-w-2xl">
        <Input type="number" min={50} max={5000} step={50}></Input>
        <div><Button disabled>Пополнить</Button></div>
      </div>
    </Card>
  )
}

function AccountInfo() {
  const { user } = useAuth()

  return (
    <section>

      <h2 className="text-lg font-semibold mb-4">
        Текущая информация
      </h2>

      <div className="space-y-2">

        <div>
          <b>Ник:</b> {user?.username}
        </div>

        <div>
          <b>Email:</b> {user?.email}
        </div>

        <div>
          <b>Дата регистрации:</b> {user?.createdAt.slice(0, 10)}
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

    </section>
  );
}

export function ChangePassword() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<{ text: string; isError: boolean } | null>(null);

  const isPasswordValid = next.length >= 6;
  const isMatch = next === repeat;
  const isFormValid = current.length > 0 && isPasswordValid && isMatch;
  const isDisabled = isLoading || !isFormValid;

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setStatus(null);

    const payload: ChangePasswordData = {
      currentPassword: current,
      newPassword: next,
    };

    try {
      await authService.changePassword(payload);
      setStatus({ text: "Пароль успешно изменен!", isError: false });
      setCurrent("");
      setNext("");
      setRepeat("");
    } catch (err: any) {
      setStatus({ text: err.message || "Не удалось изменить пароль", isError: true });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="max-w-2xl">
      <h2 className="text-lg font-semibold mb-4">Смена пароля</h2>

      {status && (
        <div className={`p-3 mb-4 rounded-md text-sm font-medium border text-center ${status.isError
          ? 'bg-destructive/10 text-destructive border-destructive/20'
          : 'bg-green-500/10 text-green-600 border-green-500/20'
          }`}>
          {status.text}
        </div>
      )}

      <form onSubmit={handleChangePassword} className="space-y-3">
        <PasswordInput
          placeholder="Текущий пароль"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />

        <PasswordInput
          placeholder="Новый пароль (минимум 6 симв.)"
          value={next}
          onChange={(e) => setNext(e.target.value)}
        />

        <PasswordInput
          placeholder="Повторите пароль"
          value={repeat}
          onChange={(e) => setRepeat(e.target.value)}
        />

        {next && repeat && !isMatch && (
          <p className="text-xs text-destructive">Пароли не совпадают</p>
        )}
        <div>
          <Button type="submit" disabled={isDisabled}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Сменить пароль
          </Button>
        </div>
      </form>
    </section>
  );
}

export function DeleteAccount() {
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<{ text: string; isError: boolean } | null>(null);
  const { updateUser } = useAuth();
  const navigate = useNavigate()
  const handleRemoveAccount = async () => {
    setIsLoading(true);
    setStatus(null);

    try {
      await authService.deleteAccount();
      navigate("/auth/login")
      updateUser()
      setStatus({ text: "Аккаунт успешно удален.", isError: false });
    } catch (err: any) {
      setStatus({ text: err.message || "Ошибка при деактивации аккаунта", isError: true });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="w-full p-6 border border-destructive/20 rounded-xl bg-glass">
      <h2 className="text-lg font-semibold mb-2 text-destructive">Удаление аккаунта</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Это действие необратимо. Все ваши виртуальные машины, настройки и персональные данные будут уничтожены навсегда.
      </p>

      {status && (
        <div className={`p-3 mb-4 rounded-md text-sm font-medium border text-center ${status.isError ? 'bg-destructive/10 text-destructive' : 'bg-green-500/10 text-green-600'
          }`}>
          {status.text}
        </div>
      )}

      <AlertDialog>
        <AlertDialogTrigger>
          <Button variant="destructive" disabled={isLoading} className="w-full sm:w-auto">
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Удалить аккаунт
          </Button>
        </AlertDialogTrigger>

        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Вы уверены?</AlertDialogTitle>
            <AlertDialogDescription>
              Это действие нельзя отменить.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemoveAccount}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Да, удалить навсегда
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}