/* global mobx */
sap.ui.define([
    "sg/gov/jtc/JTC-InvoiceApp/controller/BaseController",
    "sg/gov/jtc/JTC-InvoiceApp/libs/mobxModel/MobxModel",
    "sg/gov/jtc/JTC-InvoiceApp/model/AppStore",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "sap/ui/model/json/JSONModel" //Swmai 21/06.2020
], function(BaseController, MobxModel, appStore, MessageBox, MessageToast,JSONModel) {

    return BaseController.extend("sg.gov.jtc.JTC-InvoiceApp.controller.App", {
        onInit: function() {
            //Implemented session tinmeout by swami on 19/05/2020 after discussed with team
            //this.idletimeout(); //swami 20.09.2020 moved to master controller

            this.getView().addStyleClass(this.getOwnerComponent().getContentDensityClass());
            this.setupObservable();
        },

        onAfterRendering: function() {
            var oModel = this.getOwnerComponent();
			oModel.getService("ShellUIService").then(
                function(oShellUIService) {
                    if (oShellUIService) {
                        oModel.getModel("inv").read("/AppNavigationSet", {
                            filters: [], //[new sap.ui.model.Filter('AppModule','EQ', 'AO')],
                            success: function(oData, response) {
                                var aHierarchy = [],
                                    arrElement = {};
                                if (oData !== undefined) {
                                    for (var i = 0; i < oData.results.length; i++) {
                                        arrElement = oData.results[i];
                                        delete arrElement.__metadata;
                                        if (arrElement.AppModule !== 'IP') {
                                            aHierarchy.push(arrElement);
                                        }
                                    }
                                    console.log("APP Hierarchy: ", aHierarchy);
                                    oShellUIService.setHierarchy(aHierarchy);
                                }
                            },
                            error: function(oError) {
                                console.error(oError);
                            }
                        });
                    }
                },
                function(sError) {
                    jQuery.sap.log.error(
                        sError,
                        "perhaps the manifest.json of this application was misconfigured"
                    );
                }
            );
        },

        setupObservable() {
            //const that = this; swami commented on 30.06.2020 as not in used
            this.appState = appStore;
            // this.uiState = mobx.observable({
            // 	invoices: [],
            // 	users: [],
            // 	createInvoiceRx(oInvoice) {
            // 		return mobx.extendObservable(oInvoice, {
            // 			get requestorName() {
            // 				const user = _.find(that.uiState.users, ["UserID", this.RequestorID]);
            // 				if (user) {
            // 					return user.FullName;
            // 				}
            // 				return this.RequestorID;
            // 			}
            // 		});
            // 	}
            // },{
            // 	createInvoiceRx: mobx.action
            // },{
            // 	name: "uiState"
            // });
            this.appModel = new MobxModel(this.appState);
            this.appModel.setSizeLimit(10000);
            this.getOwnerComponent().setModel(this.appModel);
            this.appState.callbackModelRefresh = _.debounce(() => this.appModel.refresh(), 500);
        },
      
/*        //Implemented session tinmeout by swami on 19/05/2020 after discussed with team and moved to master controller on 20.09.2020
        idletimeout: function() {
        	
            //var IDLE_TIMEOUT = 1140; //seconds 19 MINUTES
            var IDLE_TIMEOUT = this.appState.aux.timeOut; //seconds 19 MINUTES
            //var IDLE_TIMEOUT = 10; //seconds 19 MINUTES
            
            var IDLE_TIMEOUT2 = IDLE_TIMEOUT + 60; //seconds
            //var IDLE_TIMEOUT2 = IDLE_TIMEOUT + 5; //seconds
            var currpath = window.location.href;
            
            var msgFlah = "N";
            //https://sapdevfio1.jtcdev.gov.sg:9001/fiori?sap-client=100&sap-language=EN

            var _idleSecondsTimer = null;

            var _idleSecondsCounter = 0;
            var _idleSecondsCounter2 = _idleSecondsCounter;
            document.onclick = function() {
            	if(_idleSecondsCounter > _idleSecondsCounter2){
            	_idleSecondsCounter2 = _idleSecondsCounter;	
            	}
                _idleSecondsCounter = 0;
            };
            document.onmousemove = function() {
            	if(_idleSecondsCounter > _idleSecondsCounter2){
            	_idleSecondsCounter2 = _idleSecondsCounter;	
            	}
                _idleSecondsCounter = 0;
            };
            document.onkeypress = function() {
            	if(_idleSecondsCounter > _idleSecondsCounter2){
            	_idleSecondsCounter2 = _idleSecondsCounter;	
            	}
                _idleSecondsCounter = 0;
            };
            _idleSecondsTimer = window.setInterval(CheckIdleTime, 1000);

            function CheckIdleTime() {
                _idleSecondsCounter++;
                if (_idleSecondsCounter >= IDLE_TIMEOUT && msgFlah === "N") {
                    _idleSecondsCounter = 0;
                    window.clearInterval(_idleSecondsTimer);
                    if (currpath.includes("local") || currpath.includes("sapdev") || currpath.includes("sapqa")) {
                        //commented as other changes must release to qa first
                        msgFlah = "Y";
                        MessageBox.warning("Click OK to stay logged-on within a minute", {
                            icon: MessageBox.Icon.WARNING,
                            title: "IDLE time is being reached 20 minutes!",
                            onClose: function() {
                                if (_idleSecondsCounter2 + IDLE_TIMEOUT >= IDLE_TIMEOUT2) {
                                	MessageToast.show("Your session expired!");
                                    window.location.reload();
                                } 
                                msgFlah = "N";
                            }
                        });
                        _idleSecondsTimer = window.setInterval(CheckIdleTime, 1000);
                    }
                }
            }
        }*/
    });
});