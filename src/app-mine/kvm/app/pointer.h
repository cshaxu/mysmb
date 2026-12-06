#ifndef MINE_APP_POINTER_H
#define MINE_APP_POINTER_H

#include "app.h"
#include "kvm/input_event.h"

void mine_pointer_event(MineApp *app,const struct mygames_kvm_input_event *event);

#endif
