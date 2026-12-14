import {sqliteTable,text,integer,blob,uniqueIndex,index} from "drizzle-orm/sqlite-core";
export const exposures=sqliteTable("exposures",{
 id:text("id").primaryKey(),
 day:text("day").notNull(),
 author:text("author").notNull(),
 time:integer("time").notNull(),
 settings:text("settings").notNull(),
 frame:blob("frame",{mode:"buffer"}),
 thumb:blob("thumb",{mode:"buffer"})
},t=>[uniqueIndex("one_daily").on(t.day,t.author),index("day_order").on(t.day,t.time)]);
