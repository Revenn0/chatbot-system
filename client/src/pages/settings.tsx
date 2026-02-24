import { useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSettings } from "@/hooks/use-settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Plus, Trash2, Save, Bot, MessageSquare, ListTodo, Key } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const keywordSchema = z.object({
  keyword: z.string().min(1, "Keyword required"),
  response: z.string().min(1, "Response required"),
});

const menuSchema = z.object({
  option: z.string().min(1, "Option required"),
  response: z.string().min(1, "Response required"),
});

const settingsSchema = z.object({
  welcomeMessage: z.string().min(1, "Welcome message is required"),
  outOfOfficeMessage: z.string().min(1, "Out of office message is required"),
  outOfOfficeEnabled: z.boolean(),
  keywords: z.array(keywordSchema),
  menu: z.array(menuSchema),
});

type SettingsForm = z.infer<typeof settingsSchema>;

export default function SettingsPage() {
  const { settings, isLoading, updateSettings, isUpdating } = useSettings();

  const form = useForm<SettingsForm>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      welcomeMessage: "",
      outOfOfficeMessage: "",
      outOfOfficeEnabled: false,
      keywords: [],
      menu: [],
    },
  });

  const { fields: keywordFields, append: appendKeyword, remove: removeKeyword } = useFieldArray({
    control: form.control,
    name: "keywords",
  });

  const { fields: menuFields, append: appendMenu, remove: removeMenu } = useFieldArray({
    control: form.control,
    name: "menu",
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        welcomeMessage: settings.welcomeMessage,
        outOfOfficeMessage: settings.outOfOfficeMessage,
        outOfOfficeEnabled: settings.outOfOfficeEnabled,
        keywords: settings.keywords as any || [],
        menu: settings.menu as any || [],
      });
    }
  }, [settings, form]);

  const onSubmit = (data: SettingsForm) => {
    updateSettings(data);
  };

  if (isLoading) {
    return (
      <div className="h-full w-full flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full w-full overflow-y-auto bg-background/50">
      <div className="max-w-5xl mx-auto p-8 space-y-8 pb-24">
        
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold tracking-tight mb-2">Bot Settings</h1>
            <p className="text-muted-foreground">Configure how your WhatsApp chatbot responds to users.</p>
          </div>
          <Button 
            onClick={form.handleSubmit(onSubmit)}
            disabled={isUpdating}
            className="h-11 px-6 rounded-xl hover-elevate shadow-lg shadow-primary/20 gap-2 font-semibold text-[15px]"
          >
            <Save className="w-4 h-4" />
            {isUpdating ? "Saving..." : "Save Changes"}
          </Button>
        </div>

        <Form {...form}>
          <form className="space-y-8">
            
            {/* Basic Messages Card */}
            <Card className="glass-card overflow-hidden border-border/50 shadow-md">
              <div className="h-2 w-full bg-gradient-to-r from-primary to-accent" />
              <CardHeader className="bg-muted/30 border-b border-border/50 pb-6">
                <CardTitle className="flex items-center gap-2 text-xl">
                  <MessageSquare className="w-5 h-5 text-primary" /> Core Messages
                </CardTitle>
                <CardDescription>Set the default responses for new and away conversations.</CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                <FormField
                  control={form.control}
                  name="welcomeMessage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">Welcome Message</FormLabel>
                      <FormDescription>Sent when a user messages the bot for the first time.</FormDescription>
                      <FormControl>
                        <Textarea 
                          {...field} 
                          className="min-h-[100px] resize-none text-[15px] leading-relaxed rounded-xl focus-visible:ring-primary/20"
                          placeholder="Olá! Como posso ajudar?"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Separator className="bg-border/60" />

                <div className="flex items-start justify-between gap-8 bg-muted/20 p-5 rounded-2xl border border-border/50">
                  <div className="flex-1 space-y-4">
                    <FormField
                      control={form.control}
                      name="outOfOfficeEnabled"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base font-semibold">Out of Office Mode</FormLabel>
                            <FormDescription>Enable this when you are not available to chat.</FormDescription>
                          </div>
                          <FormControl>
                            <Switch 
                              checked={field.value} 
                              onCheckedChange={field.onChange} 
                              className="data-[state=checked]:bg-destructive scale-110"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    {form.watch("outOfOfficeEnabled") && (
                      <FormField
                        control={form.control}
                        name="outOfOfficeMessage"
                        render={({ field }) => (
                          <FormItem className="animate-in fade-in slide-in-from-top-2 duration-300">
                            <FormLabel>Away Message</FormLabel>
                            <FormControl>
                              <Textarea 
                                {...field} 
                                className="min-h-[80px] resize-none rounded-xl focus-visible:ring-destructive/20 focus-visible:border-destructive"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Keyword Responses Card */}
            <Card className="glass-card border-border/50 shadow-md">
              <CardHeader className="bg-muted/30 border-b border-border/50 pb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-xl">
                      <Key className="w-5 h-5 text-accent" /> Keyword Responses
                    </CardTitle>
                    <CardDescription className="mt-1">Trigger specific responses when users type exact keywords.</CardDescription>
                  </div>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    className="gap-2 rounded-xl border-dashed"
                    onClick={() => appendKeyword({ keyword: "", response: "" })}
                  >
                    <Plus className="w-4 h-4" /> Add Keyword
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {keywordFields.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground border-2 border-dashed border-border/60 rounded-2xl bg-muted/10">
                    <Key className="w-8 h-8 mx-auto mb-3 opacity-20" />
                    <p>No keywords configured. Click 'Add Keyword' to create one.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {keywordFields.map((field, index) => (
                      <div key={field.id} className="flex gap-4 items-start bg-card p-4 rounded-2xl border border-border/50 shadow-sm animate-in fade-in zoom-in-95 duration-200">
                        <div className="w-1/3">
                          <FormField
                            control={form.control}
                            name={`keywords.${index}.keyword`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">Trigger Word</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="e.g. pricing" className="rounded-lg" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="flex-1">
                          <FormField
                            control={form.control}
                            name={`keywords.${index}.response`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">Bot Reply</FormLabel>
                                <FormControl>
                                  <Textarea {...field} placeholder="Our pricing is..." className="min-h-[44px] h-[44px] rounded-lg resize-none" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="icon" 
                          className="mt-6 text-muted-foreground hover:bg-destructive/10 hover:text-destructive shrink-0"
                          onClick={() => removeKeyword(index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Menu Options Card */}
            <Card className="glass-card border-border/50 shadow-md">
              <CardHeader className="bg-muted/30 border-b border-border/50 pb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-xl">
                      <ListTodo className="w-5 h-5 text-secondary-foreground" /> Main Menu Options
                    </CardTitle>
                    <CardDescription className="mt-1">Provide users with a numbered list of choices.</CardDescription>
                  </div>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    className="gap-2 rounded-xl border-dashed"
                    onClick={() => appendMenu({ option: "", response: "" })}
                  >
                    <Plus className="w-4 h-4" /> Add Option
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {menuFields.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground border-2 border-dashed border-border/60 rounded-2xl bg-muted/10">
                    <ListTodo className="w-8 h-8 mx-auto mb-3 opacity-20" />
                    <p>No menu options configured.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {menuFields.map((field, index) => (
                      <div key={field.id} className="flex gap-4 items-start bg-card p-4 rounded-2xl border border-border/50 shadow-sm animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold mt-6 shrink-0">
                          {index + 1}
                        </div>
                        <div className="w-1/3">
                          <FormField
                            control={form.control}
                            name={`menu.${index}.option`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">Menu Text</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="e.g. Talk to Human" className="rounded-lg" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="flex-1">
                          <FormField
                            control={form.control}
                            name={`menu.${index}.response`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">Bot Action/Reply</FormLabel>
                                <FormControl>
                                  <Textarea {...field} placeholder="Connecting you to..." className="min-h-[44px] h-[44px] rounded-lg resize-none" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="icon" 
                          className="mt-6 text-muted-foreground hover:bg-destructive/10 hover:text-destructive shrink-0"
                          onClick={() => removeMenu(index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

          </form>
        </Form>
      </div>
    </div>
  );
}
