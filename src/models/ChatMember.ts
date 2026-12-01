import {
  Table,
  Column,
  Model,
  PrimaryKey,
  ForeignKey,
  BelongsTo,
  Default,
  AllowNull,
  DataType,
  Is,
} from "sequelize-typescript";
import { User } from "./User";
import { Chat } from "./Chat";

@Table({ tableName: "chat_members", timestamps: false })
export class ChatMember extends Model {
  @PrimaryKey
  @ForeignKey(() => Chat)
  @Column(DataType.UUID)
  declare chat_id: string;

  @PrimaryKey
  @ForeignKey(() => User)
  @Column(DataType.UUID)
  declare user_id: string;

  @AllowNull(false)
  @Default("member")
  @Is("memberRole", (value: string) => {
    if (!["member", "admin"].includes(value)) {
      throw new Error("role must be member or admin");
    }
  })
  @Column(DataType.STRING(10))
  declare role: "member" | "admin";

  @Default(DataType.NOW)
  @Column(DataType.DATE)
  declare joined_at: Date;

  @BelongsTo(() => User, "user_id")
  declare user: User;

  @BelongsTo(() => Chat, "chat_id")
  declare chat: Chat;
}
