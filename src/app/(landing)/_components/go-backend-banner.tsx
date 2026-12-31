"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ExternalLink, FlaskConical, MessageSquare, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { links } from "@/config/routing/links.route"
import { images } from "@/config/routing/image.route"

const STORAGE_KEY = "notter-cpp-backend-banner-hidden"

export function GoBackendBanner() {
  const [shouldRender, setShouldRender] = useState(false)
  const [isVisible, setIsVisible] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)

  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY) === "true") {
      return
    }

    setShouldRender(true)
    const frame = requestAnimationFrame(() => setIsVisible(true))

    return () => cancelAnimationFrame(frame)
  }, [])

  const hideBanner = () => {
    localStorage.setItem(STORAGE_KEY, "true")
    setIsVisible(false)
    setIsModalOpen(false)

    window.setTimeout(() => {
      setShouldRender(false)
    }, 200)
  }

  if (!shouldRender) {
    return null
  }

  return (
    <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
      <div className="pointer-events-none fixed left-0 right-0 top-16 z-[60] px-4">
        <div
          className={`pointer-events-auto relative mx-auto flex w-full max-w-6xl flex-col gap-3 rounded-lg bg-background/95 px-4 py-3 text-left shadow-lg backdrop-blur transition-all duration-200 ease-out sm:flex-row sm:items-center sm:justify-between ${
            isVisible ? "translate-y-0 opacity-100" : "-translate-y-3 opacity-0"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3 pr-10 sm:pr-0">
            <div className="mt-0.5">
              <Image
                src={images.LANDING.INAPI_LOGO}
                alt="InAPI"
                width={50}
                height={50}
                className="h-auto w-6.5"
                unoptimized
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-foreground">
                Не Go, так C++
              </h2>
              <p className="text-sm text-muted-foreground">
                Второй экспериментальный бэкенд
              </p>
            </div>
          </div>

          <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
            <DialogTrigger asChild>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="w-full"
              >
                Подробнее
              </Button>
            </DialogTrigger>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="absolute right-3 top-3 h-8 w-8 sm:static"
              onClick={hideBanner}
              aria-label="Скрыть плашку"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <DialogContent className="custom-scrollbar max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg gap-0 overflow-y-auto rounded-2xl p-4 text-left shadow-xl sm:rounded-2xl sm:p-6 md:max-w-3xl md:grid-cols-[minmax(0,1fr)_15rem] md:gap-6 motion-reduce:data-[state=open]:animate-none motion-reduce:data-[state=closed]:animate-none [&>button:last-child]:grid [&>button:last-child]:size-8 [&>button:last-child]:place-items-center [&>button:last-child]:rounded-lg">
        <div className="min-w-0 px-1">
          <div className="space-y-3 pr-9 md:pr-0">
            <DialogTitle className="text-balance text-xl leading-tight sm:text-2xl">
              Тестируем бэкенд на C++
            </DialogTitle>
          </div>
          <DialogDescription className="py-5 text-pretty text-sm leading-6 text-foreground/85">
            Эксперимент с Go не оправдал наших ожиданий. Сейчас мы тестируем второй вариант бэкенда Notter на C++ с нашей собственной библиотекой <a className="font-medium text-cyan-400 hover:opacity-80" href={links.INAPI}>InAPI</a>
          </DialogDescription>

          <div className="flex items-start gap-3 border-t pt-5 pb-6">
            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
              <MessageSquare aria-hidden="true" className="size-4" />
            </div>
            <div className="min-w-0 space-y-1">
              <h3 className="text-sm font-semibold">Помогите нам с тестированием</h3>
              <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
                Расскажите, как работает Notter, и сообщите о проблемах, если что-то пошло не так.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <DialogClose asChild>
              <Button type="button" variant="ghost" className="h-11 cursor-pointer px-5">
                Не сейчас
              </Button>
            </DialogClose>
            <Button asChild className="h-11 cursor-pointer px-5">
              <Link href={links.FEEDBACK} target="_blank" rel="noreferrer" aria-label="Оставить отзыв (откроется в новой вкладке)">
                Оставить отзыв
                <ExternalLink aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="hidden items-center justify-center rounded-xl px-5 py-10 md:flex">
          <Image
            src={images.LANDING.INAPI}
            alt=""
            width={300}
            height={300}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
