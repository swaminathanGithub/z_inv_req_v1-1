/* global moment */
/* global _ */
sap.ui.define([
    "sg/gov/jtc/JTC-InvoiceApp/controller/BaseController",
    "sap/ui/core/UIComponent",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter",
    "sap/m/MessageBox",
    "sg/gov/jtc/JTC-InvoiceApp/service/InvMaintainService",
    "sg/gov/jtc/JTC-InvoiceApp/service/InvCommonService",
    "sap/ui/export/Spreadsheet",
    "sap/m/MessageToast",
    "sap/ui/model/json/JSONModel" //Swmai 21/06.2020
    , "sap/m/Token", //Swmai 01/10.2020
    "sap/m/PDFViewer"
], function(BaseController, UIComponent, Filter, FilterOperator, Sorter, MessageBox,
    InvMaintainService, InvCommonService, SpreadSheet, MessageToast, JSONModel, Token, PDFViewer) {
    "use strict";

    var aFilters = [];
    var orFilter = [];
    var orFilters = [];

    return BaseController.extend("sg.gov.jtc.JTC-InvoiceApp.controller.Master", {
        onInit: function() {

    // {PR:ITS-124627:Submit WF issue-busy indicator
    if (this._pBusyDialog) {
    this._pBusyDialog.then(function (oBusyDialog) {
        debugger
        oBusyDialog.close();
    }.bind(this));
    }
    // }PR:ITS-124627

            this.sUser = "";
            this.dToday = "";
            this.d3MonthsAgo = "";
            this.aValidPurGrp = [];
            this.sStatus = "";
            this.fvo = "";
            this.iao = "";
            this.ipo = ""; //CR323

            this.appState = this.getOwnerComponent().getModel().getData();
            //Hoist app state to global temporarily for troubleshooting/debugging. Remove in production.
            //TODO: remove these 2 lines later
            globalThis.app = this.appState;
            globalThis.appModel = this.getOwnerComponent().getModel();
            globalThis.masterController = this;
            this.getView().addStyleClass(this.getOwnerComponent().getContentDensityClass());

            // Odata services
            this._InvCommonService = new InvCommonService();
            this._InvMaintainService = new InvMaintainService();

            //added by swami on 21/07/2020 as not reset if navigate from home to inv app	
            this.appState.resetSearch();

            //Started swami 30/05 default 3 months for other than FVO/IOA
            this.dToday = new Date();
            this.dToday.setHours(8, 0, 0, 0);
            this.d3MonthsAgo = moment().subtract(3, "months").toDate();
            this.d3MonthsAgo.setHours(8, 0, 0, 0);
            //Ended swami 30/05 default date for auto status for FVO/IOA 
            //swami 15.09.2020 filelength & size
            // Retrieve initializations //Swami 08.02.2021 Key & Text is updated to sync with all apps odata field names
            this._InvCommonService.retrieveCommonValues()
                .then(function(aMessages) {
                    debugger
                    //File name
                    this.sfileLength = _.chain(aMessages).find({
                        Key: "FILELENGTH"
                    }).get("Text", "").value();

                    //File Size
                    this.sfileSize = _.chain(aMessages).find({
                        Key: "FILESIZE"
                    }).get("Text", "").value();
                    
					//{I-GST CR333
                    this.sgst = _.chain(aMessages).find({
                        Key: "GST"
                    }).get("Text", "").value();                                        
					//}I-GST CR333
					
                    //timeout minutes
                    this.sTimeOut = _.chain(aMessages).find({
                        Key: "MINUTES"
                    }).get("Text", "").value();

                    //timeout minutes
                    this.sFrom = _.chain(aMessages).find({
                        Key: "FROM"
                    }).get("Text", "").value();

                    mobx.set(this.appState.aux, "fileLength", parseInt(this.sfileLength));
                    mobx.set(this.appState.aux, "fileSize", parseInt(this.sfileSize));
                    mobx.set(this.appState.aux, "timeOut", parseInt(this.sTimeout));
					mobx.set(this.appState.aux, "gst", this.sgst); //CR333
                    var vDateFrom = this.sFrom;
                    this.d3MonthsAgo = new Date(vDateFrom.substr(0, 4), vDateFrom.substr(4, 2) - 1, vDateFrom.substr(
                        6, 2));

                    this.idletimeout();
                    //Implemented session tinmeout by swami on 19/05/2020 after discussed with team

                }.bind(this));

            // Retrieve initializations
            this._InvMaintainService.retrieveInitialization()
                .then(function(aMessages) {
                    // At the moment backend will return user and roles only
                    // Some other initializations might be added in the future
                    this.sUserID = _.chain(aMessages).find({
                        Name: "UserID"
                    }).get("Value", "").value();

                    var that = this;
                    const jsonstrValidPrgGrp = _.chain(aMessages)
                        .find({
                            Name: "VALIDPURGRP"
                        })
                        .get("Value", "")
                        .value();
                    const aJsonValidPrgGrp = JSON.parse(jsonstrValidPrgGrp);

                    const aValidPrgGrp = _.chain(aJsonValidPrgGrp)
                        .uniqBy("ekgrp")
                        .map(function(obj) {
                            return {
                                "ekgrp": obj.ekgrp
                            };
                        }).value();
                    var i;
                    for (i = 0; i < aValidPrgGrp.length; i++) {
                        this.aValidPurGrp[i] = aValidPrgGrp[i];
                    }
                    mobx.set(this.appState.aux, "aValidPrgGrp", this.aValidPurGrp);
                    const jsonstr = _.chain(aMessages)
                        .find({
                            Name: "ROLES"
                        })
                        .get("Value", "")
                        .value();
                    const aJson = JSON.parse(jsonstr);

                    const aRoles = _.chain(aJson)
                        .uniqBy("low")
                        .map(function(obj) {
                                return {
                                    "UserID": that.sUserID,
                                    "Role": obj.low
                                };
                            }

                        ).value();

                    // Save the user roles to auxilliary object of our app state
                    mobx.set(this.appState.aux, "roles", aRoles);
                    mobx.set(this.appState.search, "userId", this.sUserID);
                    //mobx.set(this.appState.view, "frontendUser", this.sUserID); //moved
                    //this.appState.search.addRequestorToken(sUserID);
                    //Started swami 30/05 default date for auto status for FVO/IOA commended above default user id 
                    this.fvo = _.find(aRoles, {
                        Role: "PR_IP_FVO"
                    });
                    this.iao = _.find(aRoles, {
                        Role: "PR_IP_IAO"
                    });
debugger
					//CR323
					this.ipo = _.find(aRoles, {
                        Role: "PR_IP_IPO"
                    });
                    
                    //if (this.fvo || this.iao ) { //D-CR323
                    if (this.fvo || this.iao || this.ipo) { //I-CR323
                        //this.handleToggleAdvancedSearch();
                        //this.appState.resetSearchFVOIAO();
                        this.appState.view.advancedSearchVisible = true;
                        mobx.set(this.appState.search, "invDateLow", null);
                        mobx.set(this.appState.search, "invDateHigh", null);
                        
                        //mobx.set(this.appState.search, "status", this.fvo ? "04" : "05"); //D-CR323-
                        
                        if(this.fvo){
                          mobx.set(this.appState.search, "status", "04");
                        };
                        
                        if(this.iao){
                          mobx.set(this.appState.search, "status", "05");
                        };
                        
                        if(this.ipo){
                          mobx.set(this.appState.search, "status", "04");
                        };
                        
                        this.sStatus = this.appState.search.status;
                        mobx.set(this.appState.view, "roWidth", "auto"); //added by swami on 12/6/2020 screen optimize for FND

                        this.dToday = "";
                        this.d3MonthsAgo = "";
                        this.sUserID = "";
                    } else {
                        mobx.set(this.appState.view, "frontendUser", this.sUserID);
                        this.appState.search.addRequestorToken(this.sUserID);
                        mobx.set(this.appState.search, "status", "");
                        mobx.set(this.appState.search, "invDateLow", this.d3MonthsAgo);
                        mobx.set(this.appState.search, "invDateHigh", this.dToday);
                    }
                    //Ended swami 30/05 default date for auto status for FVO/IOA                    

                    this._oSearchModel = new JSONModel({
                        searchTerm: "",
                        dateFormat: "dd.MM.YYYY",
                        invDateLow: undefined,
                        invDateHigh: undefined,
                        userId: "ALLUSERS",
                        status: "ALL"
                    }, false);

                    this.getView().setModel(this._oSearchModel, "search");
                    this._oHelpModel = this.getOwnerComponent().getModel("help");

                    this._aTableSearchState = [];

                    // Model used to manipulate control states
                    var oViewModel = new JSONModel({
                        worklistTableTitle: this.getResourceBundle().getText("worklistTableTitle"),
                        saveAsTileTitle: this.getResourceBundle().getText("saveAsTileTitle", this.getResourceBundle()
                            .getText(
                                "worklistViewTitle")),
                        shareOnJamTitle: this.getResourceBundle().getText("worklistTitle"),
                        shareSendEmailSubject: this.getResourceBundle().getText(
                            "shareSendEmailMasterSubject"),
                        shareSendEmailMessage: this.getResourceBundle().getText(
                            "shareSendEmailMasterMessage", [
                                location.href
                            ]),
                        tableNoDataText: this.getResourceBundle().getText("tableNoDataText"),
                        tableBusyDelay: 0
                    });
                    //this.setModel(oViewModel, "worklistView"); 
                    this.getView().setModel(oViewModel, "worklistView");
                    this._oSearchModel.setProperty("/invDateLow", this.d3MonthsAgo);
                    this._oSearchModel.setProperty("/invDateHigh", this.dToday);

                    //this.defaultFilter();
                    this.filterTable();
                    //this.applyFilter(aFilters);
                    //Start swami 28/05 busy indication
                    sap.ui.core.BusyIndicator.hide();
                    //End swami 28/05 busy indication       
                }.bind(this));

            /*this._oSearchModel = new JSONModel({
                searchTerm: "",
                dateFormat: "dd.MM.YYYY",
                invDateLow: undefined,
                invDateHigh: undefined,
                userId: "ALLUSERS",
                status: "ALL"
            }, false);

            this.getView().setModel(this._oSearchModel, "search");
            this._oHelpModel = this.getOwnerComponent().getModel("help");

            this._aTableSearchState = [];

            // Model used to manipulate control states
            var oViewModel = new JSONModel({
                worklistTableTitle: this.getResourceBundle().getText("worklistTableTitle"),
                saveAsTileTitle: this.getResourceBundle().getText("saveAsTileTitle", this.getResourceBundle().getText(
                    "worklistViewTitle")),
                shareOnJamTitle: this.getResourceBundle().getText("worklistTitle"),
                shareSendEmailSubject: this.getResourceBundle().getText("shareSendEmailMasterSubject"),
                shareSendEmailMessage: this.getResourceBundle().getText("shareSendEmailMasterMessage", [
                    location.href
                ]),
                tableNoDataText: this.getResourceBundle().getText("tableNoDataText"),
                tableBusyDelay: 0
            });
            //this.setModel(oViewModel, "worklistView"); 
            this.getView().setModel(oViewModel, "worklistView");
            this._oSearchModel.setProperty("/invDateLow", this.d3MonthsAgo);
            this._oSearchModel.setProperty("/invDateHigh", this.dToday);*/
            //till here

            //Swami 02.10.2020 MultuInput function 
            var oMultiInput1 = this.getView().byId("IdSearchFieldMI");
            /*			oMultiInput1.setTokens([
            				new Token({text: "Token 1", key: "0001"}),
            				new Token({text: "Token 2", key: "0002"}),
            				new Token({text: "Token 3", key: "0003"}),
            				new Token({text: "Token 4", key: "0004"}),
            				new Token({text: "Token 5", key: "0005"}),
            				new Token({text: "Token 6", key: "0006"})
            			]);*/
            //*** add checkbox validator
            oMultiInput1.addValidator(function(args) {
                var text = args.text;

                return new Token({
                    key: text,
                    text: text
                });
            });
            //
        },

        idletimeout: function() {
            var lvSeconds = 60;
            var IDLE_MINUTES = this.sTimeOut;
            var IDLE_TIMEOUT = (IDLE_MINUTES * lvSeconds) - lvSeconds;
            var IDLE_TIMEOUT2 = IDLE_TIMEOUT + lvSeconds; //seconds
            var currpath = window.location.href;

            var msgFlah = "N";
            var _idleSecondsTimer = null;

            var _idleSecondsCounter = 0;
            var _idleSecondsCounter2 = _idleSecondsCounter;
            document.onclick = function() {
                if (_idleSecondsCounter > _idleSecondsCounter2) {
                    _idleSecondsCounter2 = _idleSecondsCounter;
                }
                _idleSecondsCounter = 0;
            };
            document.onmousemove = function() {
                if (_idleSecondsCounter > _idleSecondsCounter2) {
                    _idleSecondsCounter2 = _idleSecondsCounter;
                }
                _idleSecondsCounter = 0;
            };
            document.onkeypress = function() {
                if (_idleSecondsCounter > _idleSecondsCounter2) {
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
                    //Swami 06.10.2020 release to all systems
                    /*if (currpath.includes("local") || currpath.includes("sapdev") || currpath.includes(
                            "sapqa")) {*/
                    //commented as other changes must release to qa first
                    msgFlah = "Y";

                    MessageBox.warning("Click OK to stay logged-on within a minute", {
                        icon: MessageBox.Icon.WARNING,
                        title: "IDLE time is being reached " + IDLE_MINUTES + " minutes!",
                        onClose: function() {
                            if (_idleSecondsCounter2 + IDLE_TIMEOUT >=
                                IDLE_TIMEOUT2) {
                                MessageToast.show("Your session expired!");
                                window.location.reload();
                            }
                            msgFlah = "N";
                        }
                    });
                    _idleSecondsTimer = window.setInterval(CheckIdleTime, 1000);
                    //}
                }
            }
        },

        //	onBeforeRendering: function() {
        //
        //	},

        //	onAfterRendering: function() {
        //
        //	},

        onExit: function() {

        },

        onCreatePress: function(oEvent) {
            //  { I-MOD006 Start of changes CHOUDHURIB 
            // this.handleNotYetImplemented(oEvent);
            const oRouter = UIComponent.getRouterFor(this);
            var oDoc = "CREATE";
            oRouter.navTo("Create", {
                path: oDoc
            });
            //oRouter.navTo("Create");
            // End of Changes CHOUDHURIB I-MOD006 }
        },

        /*onInvoiceSelect: function(oEvent) {
            const oItem = oEvent.getSource();
            let oBindingContext = oItem.getBindingContext();
            if (!oBindingContext) {
                oBindingContext = oEvent.getParameter("rowBindingContext");
            }
            if (oBindingContext) {
                const invoice = oBindingContext.getObject();
                const sInvPath = "InvoiceSet('" + invoice.InvoiceID + "')";
                const oRouter = UIComponent.getRouterFor(this);
                oRouter.navTo("display", {
                    path: sInvPath
                });
            }
        },*/
        onInvoiceSelect: function(oEvent) {
            const oItem = oEvent.getSource();
            //let oBindingContext = oItem.getBindingContext();
            let oBindingContext = oItem.getBindingContextPath(); //comment and added by swami 02.07.2020 for TOP Search
            if (!oBindingContext) {
                oBindingContext = oEvent.getParameter("rowBindingContext");
            }
            if (oBindingContext) {
                var oItems = this.getView().getModel("inv").getObject(oBindingContext);
                //const invoice = oBindingContext.getObject();
                //const sInvPath = "InvoiceSet('" + invoice.InvoiceID + "')";
                var sInvPath = oBindingContext; //comment and added by swami 02.07.2020 for TOP Search
                sInvPath = sInvPath.replace("/", "");
                const oRouter = UIComponent.getRouterFor(this);
                //  { I-MOD006 Start of changes CHOUDHURIB 
                // oRouter.navTo("display", {
                //     path: sInvPath
                // });
                if (oItems.Status === "01" && oItems.InvoiceCategory === "PAYR" && ((oItems.ReRouteIndicator !== "X" &&
                        oItems.InvoiceType !== "PI") || oItems.InvoiceType === "PI")) {
                    oRouter.navTo("Create", {
                        path: oItems.InvoiceID
                    });
                } else {
                    oRouter.navTo("display", {
                        path: sInvPath
                    });
                    // End of Changes CHOUDHURIB I-MOD006 }
                }
            }
        },

        handleRequestorsChange: function(oEvent) {
            const oParameters = oEvent.getParameters();
            if (oParameters.type === "added") {
                oParameters.addedTokens.forEach(token => {
                    this.appState.search.addRequestorToken(token.getKey());
                });
            }
            if (oParameters.type === "removed") {
                oParameters.removedTokens.forEach(token => {
                    this.appState.search.removeRequestorToken(token.getKey());
                });
            }
            this.onSearch(); //Swami 02.07.2020 TOPSearch
        },

        //01.10.2020
        handleSearchFieldMIChange: function(oEvent) {

            this.onSearch(); //Swami 
        },
        handleResetFilters: function() {
            this.getView().byId("IdSearchFieldMI").destroyTokens();
            //this.appState.resetSearch();
            if (this.fvo || this.iao) {
                this.appState.resetSearchFVOIAO();
            } else {
                this.appState.resetSearch();
            }

            //this.defaultFilter(); //Swami 02.07.2020 TOPSearch
            this.filterTable();
        },

        handleToggleAdvancedSearch: function() {
            this.appState.toggleAdvancedSearch();
        },

        handleValueHelpRequestors: function() {
            sap.ui.require(["sg/gov/jtc/JTC-InvoiceApp/controller/ValueHelpRequestor"], function(ValueHelpRequestor) {
                "use strict";
                if (!this.valueHelpRequestor) {
                    this.valueHelpRequestor = new ValueHelpRequestor();
                }
                this.valueHelpRequestor.open(this.getView(), this.appState.userStore.users)
                    .then(aRequestorIDs => {
                        if (aRequestorIDs && aRequestorIDs.length > -1) {
                            this.appState.search.requestors.clear();
                            aRequestorIDs.map(reqId => this.appState.search.addRequestorToken(reqId));
                        }
                    });
            }.bind(this));
        },

        //***
        // Export invoice list to Excel spreadsheet
        //***
        handleExport: function() {

            this.handleExport2(); //swami commented and follow new excelformat on 29.06.2020
            return;

            const aColumns = [{
                //label: "Invoice",
                label: "Inv/CN No.",
                property: "InvoiceReference"
            }, {
                //label: "Invoice Date",
                label: "Inv/CN Date",
                property: "InvoiceReferenceDateFormatted"
            }, {
                label: "Vendor",
                property: "VendorNameInterface"
            }, {
                label: "Description",
                property: "Description"
            }, {
                label: "Requestor",
                property: "RequestorName"
            }, {
                label: "Status",
                property: "StatusText"
            }, {
                label: "Amount ($)",
                property: "AmountAfterGst"
            }, {
                label: "Action Required By",
                property: "ActionRequiredBy"
            }, {
                label: "Purchasing Group",
                property: "PurchasingGroup"
            }];

            const aInvoices = this.appState.masterExportList;
            new SpreadSheet({
                    workbook: {
                        columns: aColumns,
                        context: {
                            sheetName: "Invoices"
                        }
                    },
                    dataSource: aInvoices,
                    fileName: "InvoiceSearchResults.xlsx"
                })
                .build()
                .then(function() {
                    MessageToast.show("Export invoice list to Excel spreadsheet.");
                });
        },

        handleExport2: function() {
            //mobx.set(this.appState.view, "searchIsRunning", true);
            mobx.set(this.appState.view, "searchIsRunningforXLS", true);
            //Start swami 28/05 busy indication
            //sap.ui.core.BusyIndicator.show(0);
            //End swami 28/05 busy indication            
            //const invMaintainService = new InvMaintainService();
            this.getFilter();
            this._InvMaintainService.retrieveInvoices(aFilters)
                .then(results => {

                    this._aInvoices = results.map((obj) => {
                        //appStore.invoiceStore.invoices = results.map((obj) => {
                        const oInv = _.omit(obj, ["__metadata"]);
                        //Summarize credit notes if any
                        return oInv;
                    });

                    //appStore.invoiceStore.setInvoices(_.cloneDeep(aInvoices));
                    //appStore.invoiceStore.invoices.replace(aInvoices);

                    const aColumns = [{
                        label: "Inv/CN No.",
                        property: "InvoiceReference"
                    }, {
                        label: "Inv/CN Date",
                        property: "InvoiceReferenceDateFormatted",
                        type: "date"
                    }, {
                        label: "Vendor",
                        property: "VendorNameInterface"
                    }, {
                        label: "Description",
                        property: "Description"
                    }, {
                        label: "Requestor",
                        property: "RequestorName"
                    }, {
                        label: "Status",
                        property: "StatusText"
                    }, {
                        label: "Amount ($)",
                        //netAmountFormatted
                        property: "AmountAfterGst"
                    }, {
                        label: "Action Required By",
                        property: "ActionRequiredBy"
                    }, {
                        label: "Purchasing Group",
                        property: "PurchasingGroup"
                    }];
                    //const aInvoices = this.appState.masterExportList;
                    const aKeys = aColumns.map(col => col.property);
                    //const aHeaders = aColumns.map(col => col.label);
                    const aHeaderRow = _.reduce(aColumns, (result, col) => {
                        result[col.property] = col.label;
                        return result;
                    }, {});
                    //const aInvoiceRows = aInvoices.map(oInvoice => {
                    const aInvoiceRows = this._aInvoices.map(oInvoice => {
                        return _.pick(oInvoice, aKeys);
                    });
                    const aInvoicesExport = [aHeaderRow, ...aInvoiceRows];
                    const worksheet = XLSX.utils.json_to_sheet(aInvoicesExport, {
                        header: aKeys,
                        skipHeader: true
                    });
                    mobx.set(this.appState.view, "searchIsRunning", false);
                    const workBook = XLSX.utils.book_new();
                    XLSX.utils.book_append_sheet(workBook, worksheet, "Invoices");
                    XLSX.writeFile(workBook, "InvoiceSearchResults.xlsx");
                    mobx.set(this.appState.view, "searchIsRunningforXLS", false);
                    //Start swami 28/05 busy indication
                    //sap.ui.core.BusyIndicator.hide();
                    //End swami 28/05 busy indication                        
                });
        },

        //***
        // Delete draft invoice
        //***
        handleDeleteInvoice: function(oEvent) {
            try {
                const oContext = oEvent.getSource().getBindingContext("local");
                const sPath = oContext.getPath();
                // eslint-disable-next-line no-unused-vars
                const oData = oContext.getProperty(sPath);
                // Delete handling here
            } catch (ex) {
                // Error handling here
            }

            this.handleNotYetImplemented(oEvent);
        },

        handleHelpPress: function(oEvent) {
            // Start of Changes MOD006 - - 30.07.2021
            // this.handleNotYetImplemented(oEvent);
            this._sValidPath = "/sap/public/bc/ui2/help/Payment Request Help FAQ.pdf";
            this._oModel = this.getView().getModel("HelpFile");
            var oSource = {
                Source: this._sValidPath,
                Title: "Help",
                Height: "600px"
            };
            this._oModel.setData(oSource);
            if (!this._InvHelp) {
                this._InvHelp = sap.ui.xmlfragment(
                    "sg.gov.jtc.JTC-InvoiceApp.view.dialogInvHelp",
                    this
                );
                this.getView().addDependent(this._InvHelp);
            }
            this._oModel.setProperty("/Source", this._sValidPath);
            this._InvHelp.open();
        },
        // Start of Changes MOD006 - - 30.07.2021
        closeHelp: function() {
            this._InvHelp.close();
            this.getView().getModel().refresh(true);
        },
        // End of Changes MOD006 - 30.07.2021

        //added this method by swami on 16/05/2020 to fix search issue and altered on 19.06.2020
        /*        onSearch: function(oEvent) {
                    //added by swmai on 16/06/2020 for search issue after detail page refresh
                    var oSearchTerm = this.getView().byId("IdSearchField");
                    if (oSearchTerm) {
                        if (oSearchTerm.getValue() === " ") {
                            oSearchTerm.setValue("");
                        }
                    }
                    if (!oSearchTerm.getValue() &&
                        oEvent.getParameters("query").clearButtonPressed === false && !oEvent.getParameters("query").query
                    ) {
                        oSearchTerm.setValue(" ");
                    }
                    if (oEvent.getParameters("query").query) {
                        oSearchTerm.setValue("");
                        oSearchTerm.setValue(oEvent.getParameters("query").query);
                    }
                },
                //added this new method by swami on 19.06.2020
                onUpdateFinished: function(oEvent) {
                    if (this.processStarted) {
                        sap.ui.core.BusyIndicator.hide();
                    }
                },*/
        /*onSearch2: function(oEvent) {
            //added by swmai on 16/06/2020 for search issue after detail page refresh
            var oSearchTerm = this.getView().byId("IdSearchField");
            if (oSearchTerm) {
                if (oSearchTerm.getValue() === " ") {
                    oSearchTerm.setValue("");
                }
            }
            if (oEvent) {
                if (!oSearchTerm.getValue() &&
                    oEvent.getParameters("query").clearButtonPressed === false && !oEvent.getParameters("query").query
                ) {
                    oSearchTerm.setValue(" ");
                }
                if (oEvent.getParameters("query").query) {
                    oSearchTerm.setValue("");
                    oSearchTerm.setValue(oEvent.getParameters("query").query);
                }
            }

        },*/
        //added this new method by swami on 19.06.2020
        onUpdateFinished: function(oEvent) {
            // update the worklist's object counter after the table update
            var sTitle,
                oTable = oEvent.getSource(),
                iTotalItems = oEvent.getParameter("total");
            // only update the counter if the length is final and
            // the table is not empty
            if (iTotalItems && oTable.getBinding("items").isLengthFinal()) {
                //sTitle = this.getResourceBundle().getText("worklistTableTitleCount", [iTotalItems]);
                sTitle = "Invoice List (" + iTotalItems + ")";
            } else {
                sTitle = "Invoice List";
            }
            this.getView().getModel("worklistView").setProperty("/worklistTableTitle", sTitle);
            //Start swami 28/05 busy indication
            //sap.ui.core.BusyIndicator.hide();
            //End swami 28/05 busy indication 
        },
        /*defaultFilter: function() {
            //let aFilters = [new Filter("InvoiceCategory", FilterOperator.EQ, "EINV")];
            aFilters = [];
            
            let eINV = new Filter("InvoiceCategory", FilterOperator.EQ, "EINV");
            aFilters.push(eINV);

            if (this.dToday && this.d3MonthsAgo) {
                let invDate = new Filter("InvoiceReferenceDate", FilterOperator.BT, moment(this.d3MonthsAgo).format(
                        "YYYYMMDD"),
                    moment(this.dToday).format(
                        "YYYYMMDD"));
                aFilters.push(invDate);
            }

            //requestor
            if (this.sUserID) {
                let requestor = new Filter("RequestorID", FilterOperator.EQ, this.sUserID);
                aFilters.push(requestor);
            }

            //Status
            if (this.sStatus) {
                let status = new Filter("Status", FilterOperator.EQ, this.sStatus);
                aFilters.push(status);
            }

            var orFilter = [];
            if (this.aValidPurGrp.length > 0) {
                _.forEach(this.aValidPurGrp, function(element, i) {
                    orFilter.push(new sap.ui.model.Filter("PurchasingGroup", FilterOperator.EQ,
                        element.ekgrp));
                });
            }
            aFilters.push(new sap.ui.model.Filter(orFilter, false));

            // Apply filter to table
            var binding = this.getView().byId("invoiceListTable").getBinding("items");
            binding.filter(aFilters);
            //Start swami 28/05 busy indication
            sap.ui.core.BusyIndicator.hide();
            //End swami 28/05 busy indication                                                    
        },*/

        filterTable: function() {
            this.getFilter();
            this.applyFilter(aFilters);
        },
        getFilter: function() {

            aFilters = [];
            orFilter = [];
            orFilters = [];

            //0. mantatory filter  Swami 12.08.2020 removed filter to CDS view
            //let aEINV = new Filter("InvoiceCategory", FilterOperator.EQ, "EINV");
            //aFilters.push(aEINV);

            /*           orFilters.push(new Filter("InvoiceCategory", FilterOperator.EQ, "EINV"));
                       orFilters.push(new Filter("InvoiceCategory", FilterOperator.EQ, "BCI"));
                       aFilters.push(new Filter(orFilters, false));*/

            var sQueryMT = this.getView().byId("IdSearchFieldMI").getValue().trim();
            //var sQuery = this.getView().byId("IdSearchFieldMI").getValue().trim();
            var sQuery = sQueryMT;
            /*            if (!sQuery && sQueryMT) {
                            sQuery = sQueryMT;
                        }*/

            var aTokensMT = this.getView().byId("IdSearchFieldMI").getTokens();

            //4. Purgrp
            var oPurGrp = this.getView().byId("IDPurGrp").getValue();
            // Get an array of the keys of the tokens and join them together with a "," inbetween
            if (oPurGrp) {
                let purgrp = new Filter("PurchasingGroup", FilterOperator.EQ, oPurGrp);
                aFilters.push(purgrp);
            } else
            if (!sQuery && aTokensMT.length === 0) {
                if (this.aValidPurGrp.length > 0) {
                    _.forEach(this.aValidPurGrp, function(element, i) {
                        orFilter.push(new Filter("PurchasingGroup", FilterOperator.EQ,
                            element.ekgrp));
                    });
                }
                aFilters.push(new Filter(orFilter, false));
            }

            //1. Date
            var dateRange = this.byId("dateRangeSelection");
            var date1 = dateRange.getDateValue();
            var date2 = dateRange.getSecondDateValue();
            if (date1) {
                aFilters.push(new Filter("InvoiceReferenceDate", FilterOperator.BT, moment(date1).format("YYYYMMDD"),
                    moment(date2).format("YYYYMMDD")));
            }

            //2. requestor
            var aTokens = this.getView().byId("search-requestors").getTokens();
            _.forEach(aTokens, function(element, i) {
                aFilters.push(new Filter("RequestorID", FilterOperator.EQ,
                    aTokens[i].getKey()));
            });

            //3. search term
            if (sQuery) {
                this.pushFilter(sQuery);
            }

            //2. Multi search
            var that = this;
            _.forEach(aTokensMT, function(element, i) {
                if (sQuery !== aTokensMT[i].getKey()) {
                    sQuery = aTokensMT[i].getKey();
                }

                //3. search term
                if (sQuery) {

                    that.pushFilter(sQuery);
                }
            });

            //5.Status
            var oStatus = this.getView().byId("IDStatus").getSelectedKey();
            if (oStatus) {
                aFilters.push(new Filter("Status", FilterOperator.EQ, oStatus));
            }
            //6.Action required by 
            var oActReqBy = this.getView().byId("IDActReqBy").getSelectedKey();
            if (oActReqBy) {
                aFilters.push(new Filter("InvoiceApprovingOfficer", FilterOperator.EQ, oActReqBy));
            }
        },
        applyFilter: function(aFilter) {
            // Apply filter to table
            var binding = this.getView().byId("invoiceListTable").getBinding("items");
            binding.filter(aFilter);
            //Start swami 28/05 busy indication
            sap.ui.core.BusyIndicator.hide();
            //End swami 28/05 busy indication                                                    
        },
        pushFilter: function(sQueryValue) {
            var sQueryUpper = sQueryValue.toUpperCase();
            var sQueryLower = sQueryValue.toLowerCase();
            var sQueryUpLow = sQueryValue[0].toUpperCase() + sQueryValue.substr(1).toLowerCase();
            var sQuerylodash = _.startCase(sQueryValue);

            orFilter.push(new Filter("InvoiceReference", FilterOperator.Contains,
                sQueryValue));
            orFilter.push(new Filter("InvoiceReference", FilterOperator.Contains,
                sQueryUpper));
            orFilter.push(new Filter("InvoiceReference", FilterOperator.Contains,
                sQueryLower));
            orFilter.push(new Filter("InvoiceReference", FilterOperator.Contains,
                sQueryUpLow));
            orFilter.push(new Filter("InvoiceReference", FilterOperator.Contains, sQuerylodash));

            orFilter.push(new Filter("Description", FilterOperator.Contains, sQueryValue));
            orFilter.push(new Filter("Description", FilterOperator.Contains, sQueryUpper));
            orFilter.push(new Filter("Description", FilterOperator.Contains, sQueryLower));
            orFilter.push(new Filter("Description", FilterOperator.Contains, sQueryUpLow));
            orFilter.push(new Filter("Description", FilterOperator.Contains, sQuerylodash));

            orFilter.push(new Filter("VendorName", FilterOperator.Contains, sQueryValue));
            orFilter.push(new Filter("VendorName", FilterOperator.Contains, sQueryUpper));
            orFilter.push(new Filter("VendorName", FilterOperator.Contains, sQueryLower));
            orFilter.push(new Filter("VendorName", FilterOperator.Contains, sQueryUpLow));
            orFilter.push(new Filter("VendorName", FilterOperator.Contains, sQuerylodash));

            aFilters.push(new Filter(orFilter, false));
        },
        onSearch: function(oEvent) {
            //0. mantatory filter
            this.filterTable();
        },

    });

});